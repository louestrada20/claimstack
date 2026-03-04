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
 * Creates a Stripe Connect Express account for a hunter and returns the onboarding URL.
 * If the hunter already has an account, returns a link to update/refresh the account.
 */
export const createConnectAccount = async (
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
      message: "Creating Stripe Connect account",
      level: "info",
      data: { userId: user.id },
    });

    // Get hunter profile
    const hunterProfile = await prisma.hunterProfile.findUnique({
      where: { userId: user.id },
    });

    if (!hunterProfile) {
      return toActionState("ERROR", "Hunter profile not found. Please complete your hunter profile first.");
    }

    let stripeAccountId = hunterProfile.stripeAccountId;

    // Create a new Stripe Connect account if one doesn't exist
    if (!stripeAccountId) {
      const account = await stripe.accounts.create({
        type: "express",
        country: "US", // Default to US, can be made dynamic based on user location
        email: user.email,
        capabilities: {
          transfers: { requested: true },
        },
        business_type: "individual",
        metadata: {
          hunterProfileId: hunterProfile.id,
          userId: user.id,
        },
      });

      stripeAccountId = account.id;

      // Save the account ID to the hunter profile
      await prisma.hunterProfile.update({
        where: { id: hunterProfile.id },
        data: { stripeAccountId: account.id },
      });

      Sentry.addBreadcrumb({
        category: "stripe-connect.action",
        message: "Created new Stripe Connect account",
        level: "info",
        data: { stripeAccountId: account.id, hunterProfileId: hunterProfile.id },
      });
    }

    // Create an account link for onboarding
    const accountLink = await stripe.accountLinks.create({
      account: stripeAccountId,
      refresh_url: `${getBaseUrl()}${hunterEarningsPath()}?connect_refresh=true`,
      return_url: `${getBaseUrl()}${hunterEarningsPath()}?connect_success=true`,
      type: "account_onboarding",
    });

    accountLinkUrl = accountLink.url;
  } catch (error) {
    captureSentryError(error, {
      userId: user.id,
      action: "create-connect-account",
      level: "error",
    });

    // Handle specific Stripe errors
    if (error instanceof Error) {
      if (error.message.includes("account_invalid")) {
        return toActionState("ERROR", "Invalid account configuration. Please contact support.");
      }
      if (error.message.includes("rate_limit")) {
        return toActionState("ERROR", "Too many requests. Please try again later.");
      }
    }

    return fromErrorToActionState(error);
  }

  // Redirect to Stripe onboarding
  redirect(accountLinkUrl);
};
