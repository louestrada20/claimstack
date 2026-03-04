import * as Sentry from "@sentry/nextjs";
import Stripe from "stripe";
import { PayoutStatus } from '@/generated/prisma/client';
import { prisma } from "@/lib/prisma";

/**
 * Handles transfer.created and transfer.updated webhook events.
 * Updates the BountyPayout record with the latest transfer status.
 */
export async function handleTransferUpdate(transfer: Stripe.Transfer) {
  try {
    Sentry.addBreadcrumb({
      category: "stripe-connect.webhook",
      message: "Processing transfer event",
      level: "info",
      data: { transferId: transfer.id },
    });

    // Find the payout by Stripe transfer ID
    const payout = await prisma.bountyPayout.findUnique({
      where: { stripeTransferId: transfer.id },
    });

    if (!payout) {
      console.log(`No payout found for transfer ${transfer.id}`);
      return;
    }

    // Determine status based on transfer state
    let status: PayoutStatus = PayoutStatus.PROCESSING;
    let completedAt: Date | null = null;

    // Check if transfer was reversed (failed)
    if (transfer.reversed) {
      status = PayoutStatus.FAILED;
    } else if (transfer.amount === transfer.amount_reversed) {
      // Fully reversed
      status = PayoutStatus.CANCELLED;
    } else {
      // Transfer successful
      status = PayoutStatus.COMPLETED;
      completedAt = new Date();
    }

    // Update the payout record
    await prisma.bountyPayout.update({
      where: { id: payout.id },
      data: {
        status,
        completedAt,
      },
    });

    Sentry.addBreadcrumb({
      category: "stripe-connect.webhook",
      message: "Updated payout status",
      level: "info",
      data: {
        payoutId: payout.id,
        status,
      },
    });
  } catch (error) {
    Sentry.captureException(error, {
      tags: {
        webhook: "stripe-connect",
        action: "transfer-update",
      },
      extra: { transferId: transfer.id },
    });
    throw error;
  }
}

/**
 * Handles transfer.failed webhook events.
 * Marks the payout as failed with the error reason.
 */
export async function handleTransferFailed(
  transfer: Stripe.Transfer,
  failureMessage?: string
) {
  try {
    Sentry.addBreadcrumb({
      category: "stripe-connect.webhook",
      message: "Processing transfer.failed event",
      level: "warning",
      data: { transferId: transfer.id },
    });

    const payout = await prisma.bountyPayout.findUnique({
      where: { stripeTransferId: transfer.id },
    });

    if (!payout) {
      console.log(`No payout found for failed transfer ${transfer.id}`);
      return;
    }

    await prisma.bountyPayout.update({
      where: { id: payout.id },
      data: {
        status: PayoutStatus.FAILED,
        failureReason: failureMessage || "Transfer failed",
      },
    });

    Sentry.addBreadcrumb({
      category: "stripe-connect.webhook",
      message: "Marked payout as failed",
      level: "warning",
      data: { payoutId: payout.id, failureMessage },
    });
  } catch (error) {
    Sentry.captureException(error, {
      tags: {
        webhook: "stripe-connect",
        action: "transfer-failed",
      },
      extra: { transferId: transfer.id },
    });
    throw error;
  }
}
