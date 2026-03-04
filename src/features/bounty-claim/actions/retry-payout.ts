"use server";

import * as Sentry from "@sentry/nextjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  ActionState,
  fromErrorToActionState,
  toActionState,
} from "@/components/form/utils/to-action-state";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { retryPayout } from "@/features/bounty-claim/service/create-payout";
import { PayoutStatus } from '@/generated/prisma/client';
import { prisma } from "@/lib/prisma";
import { captureSentryError } from "@/lib/sentry/capture-error";
import { hunterEarningsPath } from "@/paths";

const retryPayoutSchema = z.object({
  payoutId: z.string().min(1, "Payout ID is required"),
});

/**
 * Retry a failed or awaiting-setup payout.
 * Can be called by the hunter from their earnings page.
 */
export const retryPayoutAction = async (
  _actionState: ActionState,
  formData: FormData
) => {
  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  try {
    Sentry.addBreadcrumb({
      category: "bounty-claim.action",
      message: "Retrying payout",
      level: "info",
      data: { userId: user.id },
    });

    // Validate input
    const { payoutId } = retryPayoutSchema.parse({
      payoutId: formData.get("payoutId"),
    });

    // Get the payout and verify ownership
    const payout = await prisma.bountyPayout.findUnique({
      where: { id: payoutId },
      include: {
        claim: {
          include: {
            hunterProfile: true,
          },
        },
      },
    });

    if (!payout) {
      return toActionState("ERROR", "Payout not found");
    }

    // Verify the payout belongs to this user's hunter profile
    if (payout.claim.hunterProfile.userId !== user.id) {
      return toActionState("ERROR", "Not authorized to retry this payout");
    }

    // Verify payout is in a retriable status
    if (
      payout.status !== PayoutStatus.FAILED &&
      payout.status !== PayoutStatus.AWAITING_SETUP
    ) {
      return toActionState(
        "ERROR",
        `Payout cannot be retried (current status: ${payout.status})`
      );
    }

    // Attempt to retry the payout
    const result = await retryPayout(payoutId);

    if (result.status === PayoutStatus.PROCESSING) {
      revalidatePath(hunterEarningsPath());
      return toActionState("SUCCESS", "Payout initiated and processing!");
    } else if (result.status === PayoutStatus.AWAITING_SETUP) {
      return toActionState(
        "ERROR",
        `Cannot process payout: ${result.error}. Please complete your payment setup first.`
      );
    } else if (result.status === PayoutStatus.FAILED) {
      revalidatePath(hunterEarningsPath());
      return toActionState(
        "ERROR",
        `Payout failed: ${result.error}. Please try again later.`
      );
    }

    Sentry.addBreadcrumb({
      category: "bounty-claim.action",
      message: "Payout retry completed",
      level: "info",
      data: { payoutId, status: result.status },
    });
  } catch (error) {
    captureSentryError(error, {
      userId: user.id,
      action: "retry-payout",
      level: "error",
    });

    return fromErrorToActionState(error, formData);
  }

  revalidatePath(hunterEarningsPath());
  return toActionState("SUCCESS", "Payout processed");
};
