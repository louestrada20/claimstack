"use server";

import * as Sentry from "@sentry/nextjs";
import { redirect } from "next/navigation";
import {
  ActionState,
  fromErrorToActionState,
  toActionState,
} from "@/components/form/utils/to-action-state";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { prisma } from "@/lib/prisma";
import { captureSentryError } from "@/lib/sentry/capture-error";
import { stripe } from "@/lib/stripe";

/**
 * Creates a login link to the Stripe Express dashboard.
 * Allows hunters to manage their payout settings, view balance, etc.
 */
export const getConnectDashboardLink = async (
  _actionState: ActionState
): Promise<ActionState> => {
  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  let dashboardUrl: string;

  try {
    Sentry.addBreadcrumb({
      category: "stripe-connect.action",
      message: "Getting Stripe Connect dashboard link",
      level: "info",
      data: { userId: user.id },
    });

    // Get hunter profile with Stripe account ID
    const hunterProfile = await prisma.hunterProfile.findUnique({
      where: { userId: user.id },
    });

    if (!hunterProfile) {
      return toActionState("ERROR", "Hunter profile not found.");
    }

    if (!hunterProfile.stripeAccountId) {
      return toActionState(
        "ERROR",
        "No Stripe account found. Please set up your payment account first."
      );
    }

    if (!hunterProfile.stripeOnboardingComplete) {
      return toActionState(
        "ERROR",
        "Please complete your Stripe onboarding first."
      );
    }

    // Create a login link to the Express dashboard
    const loginLink = await stripe.accounts.createLoginLink(
      hunterProfile.stripeAccountId
    );

    dashboardUrl = loginLink.url;
  } catch (error) {
    captureSentryError(error, {
      userId: user.id,
      action: "get-connect-dashboard-link",
      level: "error",
    });

    // Handle specific Stripe errors
    if (error instanceof Error) {
      if (error.message.includes("not completed")) {
        return toActionState(
          "ERROR",
          "Please complete your Stripe account setup before accessing the dashboard."
        );
      }
    }

    return fromErrorToActionState(error);
  }

  // Redirect to Stripe dashboard
  redirect(dashboardUrl);
};
