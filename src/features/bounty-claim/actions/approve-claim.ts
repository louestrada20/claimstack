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
import { createPayout } from "@/features/bounty-claim/service/create-payout";
import { BountyClaimStatus, PayoutStatus, TicketStatus } from '@/generated/prisma/client';
import { inngest } from "@/lib/inngest";
import { prisma } from "@/lib/prisma";
import { captureSentryError } from "@/lib/sentry/capture-error";
import { ticketPath, ticketsPath } from "@/paths";

const approveClaimSchema = z.object({
  claimId: z.string().min(1, "Claim ID is required"),
  reviewMessage: z.string().max(1000, "Review message must be under 1000 characters").optional(),
});

export const approveClaim = async (
  _actionState: ActionState,
  formData: FormData
) => {
  const { user, activeOrganization } = await getAuthOrRedirect();
  let payoutMessage = "";

  try {
    Sentry.addBreadcrumb({
      category: "bounty-claim.action",
      message: "Approving claim",
      level: "info",
      data: { userId: user.id, organizationId: activeOrganization?.id },
    });

    // Validate input
    const { claimId, reviewMessage } = approveClaimSchema.parse({
      claimId: formData.get("claimId"),
      reviewMessage: formData.get("reviewMessage") || undefined,
    });

    // Get the claim with ticket and hunter profile
    const claim = await prisma.bountyClaim.findUnique({
      where: { id: claimId },
      include: {
        ticket: true,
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
        "Only submitted claims can be approved"
      );
    }

    // Use transaction to update claim and ticket atomically
    await prisma.$transaction(async (tx) => {
      // Approve the claim
      await tx.bountyClaim.update({
        where: { id: claimId },
        data: {
          status: BountyClaimStatus.APPROVED,
          reviewedAt: new Date(),
          reviewedBy: user.id,
          reviewMessage,
        },
      });

      // Update the ticket - mark as DONE and set solvedBy
      await tx.ticket.update({
        where: { id: claim.ticketId },
        data: {
          status: TicketStatus.DONE,
          solvedByUserId: claim.hunterProfile.user.id,
          solvedAt: new Date(),
        },
      });

      // Cancel all other claims on this ticket
      await tx.bountyClaim.updateMany({
        where: {
          ticketId: claim.ticketId,
          id: { not: claimId },
          status: {
            in: [
              BountyClaimStatus.PENDING,
              BountyClaimStatus.ACTIVE,
              BountyClaimStatus.SUBMITTED,
            ],
          },
        },
        data: {
          status: BountyClaimStatus.CANCELLED,
          reviewMessage: "Another solution was approved",
        },
      });

      // Update hunter profile stats
      await tx.hunterProfile.update({
        where: { id: claim.hunterProfileId },
        data: {
          totalBounties: { increment: 1 },
          totalEarnedCents: { increment: claim.ticket.bounty },
        },
      });
    });

    // Create payout record (always created, status depends on hunter's Stripe setup)
    const payoutResult = await createPayout({
      claimId,
      amountCents: claim.ticket.bounty,
      hunterProfileId: claim.hunterProfileId,
      ticketTitle: claim.ticket.title,
      hunterDisplayName: claim.hunterProfile.displayName,
    });

    // Build appropriate message based on payout status
    if (payoutResult.status === PayoutStatus.PROCESSING) {
      payoutMessage = " Payout initiated and processing.";
    } else if (payoutResult.status === PayoutStatus.AWAITING_SETUP) {
      payoutMessage = " Payout will be processed when hunter completes payment setup.";
    } else if (payoutResult.status === PayoutStatus.FAILED) {
      payoutMessage = ` Note: Payout failed (${payoutResult.error}). It can be retried later.`;
    }

    // Send notification to hunter
    await inngest.send({
      name: "app/bounty.notification",
      data: {
        type: "claim_approved",
        claimId,
        ticketId: claim.ticketId,
        organizationId: claim.ticket.organizationId,
        hunterUserId: claim.hunterProfile.user.id,
        reviewMessage: reviewMessage,
      },
    });

    Sentry.addBreadcrumb({
      category: "bounty-claim.action",
      message: "Claim approved successfully",
      level: "info",
      data: {
        claimId,
        ticketId: claim.ticketId,
        payoutStatus: payoutResult.status,
      },
    });
  } catch (error) {
    captureSentryError(error, {
      userId: user.id,
      organizationId: activeOrganization?.id,
      action: "approve-claim",
      level: "error",
    });

    return fromErrorToActionState(error, formData);
  }

  revalidatePath(ticketsPath());
  revalidatePath(ticketPath("[ticketId]"));

  return toActionState("SUCCESS", `Claim approved successfully.${payoutMessage}`);
};
