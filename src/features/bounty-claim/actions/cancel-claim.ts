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
import { BountyClaimStatus } from '@/generated/prisma/client';
import { prisma } from "@/lib/prisma";
import { captureSentryError } from "@/lib/sentry/capture-error";
import { hunterActivePath, hunterMarketplacePath } from "@/paths";

const cancelClaimSchema = z.object({
  claimId: z.string().min(1, "Claim ID is required"),
});

export const cancelClaim = async (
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
      message: "Cancelling claim",
      level: "info",
      data: { userId: user.id },
    });

    // Validate input
    const { claimId } = cancelClaimSchema.parse({
      claimId: formData.get("claimId"),
    });

    // Get the claim with hunter profile
    const claim = await prisma.bountyClaim.findUnique({
      where: { id: claimId },
      include: {
        hunterProfile: true,
        ticket: {
          include: {
            bountyClaims: {
              where: {
                status: {
                  in: [
                    BountyClaimStatus.PENDING,
                    BountyClaimStatus.ACTIVE,
                    BountyClaimStatus.SUBMITTED,
                  ],
                },
                id: { not: claimId }, // Exclude current claim
              },
            },
          },
        },
      },
    });

    if (!claim) {
      return toActionState("ERROR", "Claim not found");
    }

    // Verify ownership
    if (claim.hunterProfile.userId !== user.id) {
      return toActionState("ERROR", "You can only cancel your own claims");
    }

    // Verify claim can be cancelled (only PENDING, ACTIVE, or SUBMITTED)
    const cancellableStatuses: BountyClaimStatus[] = [
      BountyClaimStatus.PENDING,
      BountyClaimStatus.ACTIVE,
      BountyClaimStatus.SUBMITTED,
    ];

    if (!cancellableStatuses.includes(claim.status)) {
      return toActionState(
        "ERROR",
        "This claim cannot be cancelled as it has already been finalized"
      );
    }

    // Update the claim status
    await prisma.bountyClaim.update({
      where: { id: claimId },
      data: { status: BountyClaimStatus.CANCELLED },
    });

    // If this was the only active claim, revert ticket status to OPEN
    if (claim.ticket.bountyClaims.length === 0 && claim.ticket.status === "IN_PROGRESS") {
      await prisma.ticket.update({
        where: { id: claim.ticketId },
        data: { status: "OPEN" },
      });
    }
  } catch (error) {
    captureSentryError(error, {
      userId: user.id,
      action: "cancel-claim",
      level: "error",
    });

    return fromErrorToActionState(error, formData);
  }

  revalidatePath(hunterActivePath());
  revalidatePath(hunterMarketplacePath());

  return toActionState("SUCCESS", "Claim cancelled successfully");
};
