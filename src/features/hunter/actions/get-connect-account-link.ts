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
import { hunterEarningsPath } from "@/paths";
import { getBaseUrl } from "@/utils/url";

/**
 * Creates an account link for an existing Stripe Connect account.
 * Used when the hunter needs to complete onboarding or update their account.
 */
export const getConnectAccountLink = async (
  _actionState: ActionState
): Promise<ActionState> => {
  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  let accountLinkUrl: string;

  try {
    Sentry.addBreadcrumb({
      category: "stripe-connect.action",
      message: "Getting Stripe Connect account link",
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

    // Create an account link for the existing account
    const accountLink = await stripe.accountLinks.create({
      account: hunterProfile.stripeAccountId,
      refresh_url: `${getBaseUrl()}${hunterEarningsPath()}?connect_refresh=true`,
      return_url: `${getBaseUrl()}${hunterEarningsPath()}?connect_success=true`,
      type: "account_onboarding",
    });

    accountLinkUrl = accountLink.url;
  } catch (error) {
    captureSentryError(error, {
      userId: user.id,
      action: "get-connect-account-link",
      level: "error",
    });

    return fromErrorToActionState(error);
  }

  // Redirect to Stripe onboarding
  redirect(accountLinkUrl);
};
