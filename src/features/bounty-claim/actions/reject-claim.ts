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
import { BountyClaimStatus, TicketStatus } from '@/generated/prisma/client';
import { inngest } from "@/lib/inngest";
import { prisma } from "@/lib/prisma";
import { captureSentryError } from "@/lib/sentry/capture-error";
import { ticketPath, ticketsPath } from "@/paths";

const rejectClaimSchema = z.object({
  claimId: z.string().min(1, "Claim ID is required"),
  reviewMessage: z.string().min(1, "Please provide a reason for rejection").max(1000),
});

export const rejectClaim = async (
  _actionState: ActionState,
  formData: FormData
) => {
  const { user, activeOrganization } = await getAuthOrRedirect();

  try {
    Sentry.addBreadcrumb({
      category: "bounty-claim.action",
      message: "Rejecting claim",
      level: "info",
      data: { userId: user.id, organizationId: activeOrganization?.id },
    });

    // Validate input
    const { claimId, reviewMessage } = rejectClaimSchema.parse({
      claimId: formData.get("claimId"),
      reviewMessage: formData.get("reviewMessage"),
    });

    // Get the claim with ticket and hunter profile
    const claim = await prisma.bountyClaim.findUnique({
      where: { id: claimId },
      include: {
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
        hunterProfile: {
          include: {
            user: true,
          },
        },
      },
    });

    if (!claim) {
      return toActionState("ERROR", "Claim not found");
    }

    // Verify the ticket belongs to the user's organization
    if (claim.ticket.organizationId !== activeOrganization?.id) {
      return toActionState("ERROR", "Not authorized to manage this claim");
    }

    // Verify claim is in SUBMITTED status
    if (claim.status !== BountyClaimStatus.SUBMITTED) {
      return toActionState(
        "ERROR",
        "Only submitted claims can be rejected"
      );
    }

    // Use transaction to update claim and potentially ticket
    await prisma.$transaction(async (tx) => {
      // Reject the claim
      await tx.bountyClaim.update({
        where: { id: claimId },
        data: {
          status: BountyClaimStatus.REJECTED,
          reviewedAt: new Date(),
          reviewedBy: user.id,
          reviewMessage,
        },
      });

      // If there are no more active claims, revert ticket to OPEN
      if (claim.ticket.bountyClaims.length === 0) {
        await tx.ticket.update({
          where: { id: claim.ticketId },
          data: { status: TicketStatus.OPEN },
        });
      }
    });

    // Send notification to hunter
    await inngest.send({
      name: "app/bounty.notification",
      data: {
        type: "claim_rejected",
        claimId,
        ticketId: claim.ticketId,
        organizationId: claim.ticket.organizationId,
        hunterUserId: claim.hunterProfile.user.id,
        reviewMessage,
      },
    });

    Sentry.addBreadcrumb({
      category: "bounty-claim.action",
      message: "Claim rejected",
      level: "info",
      data: { claimId, ticketId: claim.ticketId },
    });
  } catch (error) {
    captureSentryError(error, {
      userId: user.id,
      organizationId: activeOrganization?.id,
      action: "reject-claim",
      level: "error",
    });

    return fromErrorToActionState(error, formData);
  }

  revalidatePath(ticketsPath());
  revalidatePath(ticketPath("[ticketId]"));

  return toActionState("SUCCESS", "Claim rejected. The hunter has been notified.");
};
