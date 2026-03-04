import * as Sentry from "@sentry/nextjs";
import Stripe from "stripe";
import { processPendingPayoutsForHunter } from "@/features/bounty-claim/service/create-payout";
import { prisma } from "@/lib/prisma";

/**
 * Handles account.updated webhook events for Stripe Connect accounts.
 * Updates hunter profile with the latest account status.
 * If payouts are now enabled, processes any pending payouts.
 */
export async function handleConnectAccountUpdate(account: Stripe.Account) {
  try {
    Sentry.addBreadcrumb({
      category: "stripe-connect.webhook",
      message: "Processing account.updated event",
      level: "info",
      data: { accountId: account.id },
    });

    // Find the hunter profile by Stripe account ID
    const hunterProfile = await prisma.hunterProfile.findUnique({
      where: { stripeAccountId: account.id },
    });

    if (!hunterProfile) {
      console.log(`No hunter profile found for Stripe account ${account.id}`);
      return;
    }

    // Determine onboarding and payout status
    const detailsSubmitted = account.details_submitted ?? false;
    const payoutsEnabled = account.payouts_enabled ?? false;

    // Check if payouts are being enabled for the first time
    const wasPayoutsDisabled = !hunterProfile.stripePayoutsEnabled;
    const payoutsNowEnabled = payoutsEnabled && wasPayoutsDisabled;

    // Update the hunter profile
    await prisma.hunterProfile.update({
      where: { id: hunterProfile.id },
      data: {
        stripeOnboardingComplete: detailsSubmitted,
        stripePayoutsEnabled: payoutsEnabled,
      },
    });

    Sentry.addBreadcrumb({
      category: "stripe-connect.webhook",
      message: "Updated hunter profile Connect status",
      level: "info",
      data: {
        hunterProfileId: hunterProfile.id,
        detailsSubmitted,
        payoutsEnabled,
        payoutsNowEnabled,
      },
    });

    // If payouts are now enabled, process any pending payouts
    if (payoutsNowEnabled) {
      Sentry.addBreadcrumb({
        category: "stripe-connect.webhook",
        message: "Payouts enabled - processing pending payouts",
        level: "info",
        data: { hunterProfileId: hunterProfile.id },
      });

      const results = await processPendingPayoutsForHunter(hunterProfile.id);

      if (results.processed > 0 || results.failed > 0) {
        Sentry.addBreadcrumb({
          category: "stripe-connect.webhook",
          message: "Processed pending payouts",
          level: "info",
          data: {
            hunterProfileId: hunterProfile.id,
            processed: results.processed,
            failed: results.failed,
          },
        });
      }
    }
  } catch (error) {
    Sentry.captureException(error, {
      tags: {
        webhook: "stripe-connect",
        action: "account-update",
      },
      extra: { accountId: account.id },
    });
    throw error;
  }
}
