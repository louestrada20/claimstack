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
import { inngest } from "@/lib/inngest";
import { prisma } from "@/lib/prisma";
import { captureSentryError } from "@/lib/sentry/capture-error";
import { hunterActivePath } from "@/paths";

const submitSolutionSchema = z.object({
  claimId: z.string().min(1, "Claim ID is required"),
  solutionMessage: z
    .string()
    .min(10, "Please provide a description of your solution (at least 10 characters)")
    .max(4000, "Solution description must be under 4000 characters"),
  solutionUrl: z
    .string()
    .url("Please provide a valid URL")
    .optional()
    .or(z.literal("")),
});

export const submitSolution = async (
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
      message: "Submitting solution",
      level: "info",
      data: { userId: user.id },
    });

    // Validate input
    const { claimId, solutionMessage, solutionUrl } = submitSolutionSchema.parse({
      claimId: formData.get("claimId"),
      solutionMessage: formData.get("solutionMessage"),
      solutionUrl: formData.get("solutionUrl") || undefined,
    });

    // Get the claim with hunter profile
    const claim = await prisma.bountyClaim.findUnique({
      where: { id: claimId },
      include: {
        hunterProfile: true,
        ticket: true,
      },
    });

    if (!claim) {
      return toActionState("ERROR", "Claim not found");
    }

    // Verify ownership
    if (claim.hunterProfile.userId !== user.id) {
      return toActionState("ERROR", "You can only submit solutions for your own claims");
    }

    // Verify claim is in ACTIVE status
    if (claim.status !== BountyClaimStatus.ACTIVE) {
      const statusMessages = {
        [BountyClaimStatus.PENDING]: "This claim is still pending approval",
        [BountyClaimStatus.SUBMITTED]: "You have already submitted a solution for this claim",
        [BountyClaimStatus.APPROVED]: "This claim has already been approved",
        [BountyClaimStatus.REJECTED]: "This claim has been rejected",
        [BountyClaimStatus.CANCELLED]: "This claim has been cancelled",
        [BountyClaimStatus.EXPIRED]: "This claim has expired",
      };
      return toActionState(
        "ERROR",
        statusMessages[claim.status] || "Cannot submit solution for this claim"
      );
    }

    // Check if claim deadline has passed
    if (claim.claimDeadline && new Date() > claim.claimDeadline) {
      // Update claim to expired
      await prisma.bountyClaim.update({
        where: { id: claimId },
        data: { status: BountyClaimStatus.EXPIRED },
      });
      return toActionState("ERROR", "Your claim deadline has passed. The claim has been marked as expired.");
    }

    // Update the claim with solution
    await prisma.bountyClaim.update({
      where: { id: claimId },
      data: {
        status: BountyClaimStatus.SUBMITTED,
        solutionMessage,
        solutionUrl: solutionUrl || null,
        submittedAt: new Date(),
      },
    });

    // Send notification to org admins about solution submission
    await inngest.send({
      name: "app/bounty.notification",
      data: {
        type: "solution_submitted",
        claimId,
        ticketId: claim.ticketId,
        organizationId: claim.ticket.organizationId,
        hunterUserId: user.id,
        solutionMessage,
        solutionUrl: solutionUrl || undefined,
      },
    });
  } catch (error) {
    captureSentryError(error, {
      userId: user.id,
      action: "submit-solution",
      level: "error",
    });

    return fromErrorToActionState(error, formData);
  }

  revalidatePath(hunterActivePath());

  return toActionState(
    "SUCCESS",
    "Solution submitted successfully! The organization will review your submission."
  );
};
