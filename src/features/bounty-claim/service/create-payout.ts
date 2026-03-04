import * as Sentry from "@sentry/nextjs";
import { PayoutMethod, PayoutStatus } from '@/generated/prisma/client';
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

type CreatePayoutParams = {
  claimId: string;
  amountCents: number;
  hunterProfileId: string;
  ticketTitle: string;
  hunterDisplayName: string;
};

type PayoutResult = {
  success: boolean;
  payoutId: string;
  status: PayoutStatus;
  transferId?: string;
  error?: string;
};

type HunterPayoutReadiness = {
  canReceive: boolean;
  stripeAccountId: string | null;
  reason?: string;
};

/**
 * Checks if a hunter can receive payouts via their current payment method.
 */
export async function canReceivePayout(
  hunterProfileId: string
): Promise<HunterPayoutReadiness> {
  const hunterProfile = await prisma.hunterProfile.findUnique({
    where: { id: hunterProfileId },
    select: {
      stripeAccountId: true,
      stripeOnboardingComplete: true,
      stripePayoutsEnabled: true,
    },
  });

  if (!hunterProfile) {
    return {
      canReceive: false,
      stripeAccountId: null,
      reason: "Hunter profile not found",
    };
  }

  if (!hunterProfile.stripeAccountId) {
    return {
      canReceive: false,
      stripeAccountId: null,
      reason: "Hunter has not set up a payment account",
    };
  }

  if (!hunterProfile.stripeOnboardingComplete) {
    return {
      canReceive: false,
      stripeAccountId: hunterProfile.stripeAccountId,
      reason: "Hunter has not completed payment account setup",
    };
  }

  if (!hunterProfile.stripePayoutsEnabled) {
    return {
      canReceive: false,
      stripeAccountId: hunterProfile.stripeAccountId,
      reason: "Hunter's payment account is pending verification",
    };
  }

  return {
    canReceive: true,
    stripeAccountId: hunterProfile.stripeAccountId,
  };
}

/**
 * Creates a payout record and attempts to process it if hunter has payment set up.
 * If hunter doesn't have payment set up, creates a deferred payout in AWAITING_SETUP status.
 */
export async function createPayout({
  claimId,
  amountCents,
  hunterProfileId,
  ticketTitle,
  hunterDisplayName,
}: CreatePayoutParams): Promise<PayoutResult> {
  try {
    Sentry.addBreadcrumb({
      category: "payout.service",
      message: "Creating payout record",
      level: "info",
      data: { claimId, amountCents, hunterProfileId },
    });

    // Check if hunter can receive payouts
    const payoutReadiness = await canReceivePayout(hunterProfileId);

    // Always create a payout record (even if hunter can't receive yet)
    const payout = await prisma.bountyPayout.create({
      data: {
        claimId,
        amountCents,
        method: PayoutMethod.STRIPE,
        stripeAccountId: payoutReadiness.stripeAccountId,
        status: payoutReadiness.canReceive
          ? PayoutStatus.PENDING
          : PayoutStatus.AWAITING_SETUP,
      },
    });

    // If hunter can't receive payouts, return with AWAITING_SETUP status
    if (!payoutReadiness.canReceive) {
      Sentry.addBreadcrumb({
        category: "payout.service",
        message: "Payout deferred - hunter payment not set up",
        level: "info",
        data: { payoutId: payout.id, reason: payoutReadiness.reason },
      });

      return {
        success: true,
        payoutId: payout.id,
        status: PayoutStatus.AWAITING_SETUP,
        error: payoutReadiness.reason,
      };
    }

    // Hunter can receive - attempt Stripe transfer
    return await processStripeTransfer(payout.id, {
      amountCents,
      stripeAccountId: payoutReadiness.stripeAccountId!,
      ticketTitle,
      hunterDisplayName,
      claimId,
    });
  } catch (error) {
    Sentry.captureException(error, {
      tags: {
        service: "payout",
        action: "create-payout",
      },
      extra: { claimId, amountCents },
    });

    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";

    // Try to create a failed payout record if we haven't created one yet
    try {
      const failedPayout = await prisma.bountyPayout.create({
        data: {
          claimId,
          amountCents,
          method: PayoutMethod.STRIPE,
          status: PayoutStatus.FAILED,
          failureReason: errorMessage,
        },
      });
      return {
        success: false,
        payoutId: failedPayout.id,
        status: PayoutStatus.FAILED,
        error: errorMessage,
      };
    } catch {
      // If we can't create a payout record (e.g., duplicate), just return error
      return {
        success: false,
        payoutId: "",
        status: PayoutStatus.FAILED,
        error: errorMessage,
      };
    }
  }
}

type ProcessTransferParams = {
  amountCents: number;
  stripeAccountId: string;
  ticketTitle: string;
  hunterDisplayName: string;
  claimId: string;
};

/**
 * Processes a Stripe transfer for an existing payout record.
 * Used both for initial payout creation and for retrying deferred payouts.
 */
export async function processStripeTransfer(
  payoutId: string,
  params: ProcessTransferParams
): Promise<PayoutResult> {
  const { amountCents, stripeAccountId, ticketTitle, hunterDisplayName, claimId } =
    params;

  try {
    Sentry.addBreadcrumb({
      category: "payout.service",
      message: "Processing Stripe transfer",
      level: "info",
      data: { payoutId, amountCents, stripeAccountId },
    });

    // Create a Stripe transfer to the connected account
    const transfer = await stripe.transfers.create({
      amount: amountCents,
      currency: "usd",
      destination: stripeAccountId,
      description: `Bounty payment for: ${ticketTitle}`,
      metadata: {
        claimId,
        payoutId,
        hunterDisplayName,
        ticketTitle,
      },
    });

    // Update the payout record with the transfer ID
    await prisma.bountyPayout.update({
      where: { id: payoutId },
      data: {
        stripeTransferId: transfer.id,
        stripeAccountId,
        status: PayoutStatus.PROCESSING,
        processedAt: new Date(),
        failureReason: null, // Clear any previous failure reason
      },
    });

    Sentry.addBreadcrumb({
      category: "payout.service",
      message: "Stripe transfer created successfully",
      level: "info",
      data: { transferId: transfer.id, payoutId },
    });

    return {
      success: true,
      payoutId,
      status: PayoutStatus.PROCESSING,
      transferId: transfer.id,
    };
  } catch (stripeError) {
    // Update payout record with failure
    const errorMessage =
      stripeError instanceof Error ? stripeError.message : "Unknown error";

    // Increment retry count
    const payout = await prisma.bountyPayout.update({
      where: { id: payoutId },
      data: {
        status: PayoutStatus.FAILED,
        failureReason: errorMessage,
        retryCount: { increment: 1 },
      },
    });

    Sentry.captureException(stripeError, {
      tags: {
        service: "payout",
        action: "stripe-transfer",
      },
      extra: {
        claimId,
        payoutId,
        amountCents,
        retryCount: payout.retryCount,
      },
    });

    return {
      success: false,
      payoutId,
      status: PayoutStatus.FAILED,
      error: errorMessage,
    };
  }
}

/**
 * Process all pending payouts for a hunter after they complete Stripe Connect setup.
 * Called when account.updated webhook indicates payouts are enabled.
 */
export async function processPendingPayoutsForHunter(
  hunterProfileId: string
): Promise<{ processed: number; failed: number }> {
  const results = { processed: 0, failed: 0 };

  try {
    // Get hunter profile with Stripe account info
    const hunterProfile = await prisma.hunterProfile.findUnique({
      where: { id: hunterProfileId },
      select: {
        stripeAccountId: true,
        stripePayoutsEnabled: true,
        displayName: true,
      },
    });

    if (!hunterProfile?.stripeAccountId || !hunterProfile.stripePayoutsEnabled) {
      Sentry.addBreadcrumb({
        category: "payout.service",
        message: "Cannot process pending payouts - Stripe not ready",
        level: "warning",
        data: { hunterProfileId },
      });
      return results;
    }

    // Find all AWAITING_SETUP payouts for this hunter
    const pendingPayouts = await prisma.bountyPayout.findMany({
      where: {
        status: PayoutStatus.AWAITING_SETUP,
        claim: {
          hunterProfileId,
        },
      },
      include: {
        claim: {
          include: {
            ticket: {
              select: {
                title: true,
              },
            },
          },
        },
      },
    });

    Sentry.addBreadcrumb({
      category: "payout.service",
      message: `Processing ${pendingPayouts.length} pending payouts`,
      level: "info",
      data: { hunterProfileId, count: pendingPayouts.length },
    });

    // Process each pending payout
    for (const payout of pendingPayouts) {
      const result = await processStripeTransfer(payout.id, {
        amountCents: payout.amountCents,
        stripeAccountId: hunterProfile.stripeAccountId,
        ticketTitle: payout.claim.ticket.title,
        hunterDisplayName: hunterProfile.displayName,
        claimId: payout.claimId,
      });

      if (result.success) {
        results.processed++;
      } else {
        results.failed++;
      }
    }

    return results;
  } catch (error) {
    Sentry.captureException(error, {
      tags: {
        service: "payout",
        action: "process-pending-payouts",
      },
      extra: { hunterProfileId },
    });
    return results;
  }
}

/**
 * Retry a failed payout.
 */
export async function retryPayout(payoutId: string): Promise<PayoutResult> {
  try {
    // Get the payout with claim and hunter info
    const payout = await prisma.bountyPayout.findUnique({
      where: { id: payoutId },
      include: {
        claim: {
          include: {
            ticket: {
              select: { title: true },
            },
            hunterProfile: {
              select: {
                id: true,
                displayName: true,
                stripeAccountId: true,
                stripePayoutsEnabled: true,
              },
            },
          },
        },
      },
    });

    if (!payout) {
      return {
        success: false,
        payoutId,
        status: PayoutStatus.FAILED,
        error: "Payout not found",
      };
    }

    // Check if payout can be retried
    if (
      payout.status !== PayoutStatus.FAILED &&
      payout.status !== PayoutStatus.AWAITING_SETUP
    ) {
      return {
        success: false,
        payoutId,
        status: payout.status,
        error: `Payout cannot be retried (status: ${payout.status})`,
      };
    }

    // Check if hunter can receive payouts now
    const payoutReadiness = await canReceivePayout(
      payout.claim.hunterProfile.id
    );

    if (!payoutReadiness.canReceive) {
      // Update status back to AWAITING_SETUP if it was FAILED
      if (payout.status === PayoutStatus.FAILED) {
        await prisma.bountyPayout.update({
          where: { id: payoutId },
          data: {
            status: PayoutStatus.AWAITING_SETUP,
            failureReason: payoutReadiness.reason,
          },
        });
      }

      return {
        success: false,
        payoutId,
        status: PayoutStatus.AWAITING_SETUP,
        error: payoutReadiness.reason,
      };
    }

    // Process the transfer
    return await processStripeTransfer(payoutId, {
      amountCents: payout.amountCents,
      stripeAccountId: payoutReadiness.stripeAccountId!,
      ticketTitle: payout.claim.ticket.title,
      hunterDisplayName: payout.claim.hunterProfile.displayName,
      claimId: payout.claimId,
    });
  } catch (error) {
    Sentry.captureException(error, {
      tags: {
        service: "payout",
        action: "retry-payout",
      },
      extra: { payoutId },
    });

    return {
      success: false,
      payoutId,
      status: PayoutStatus.FAILED,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
