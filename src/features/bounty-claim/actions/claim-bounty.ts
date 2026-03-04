"use server";

import * as Sentry from "@sentry/nextjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  ActionState,
  fromErrorToActionState,
  toActionState,
} from "@/components/form/utils/to-action-state";
import { canUserClaimBounty } from "@/features/auth/permissions";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { BountyClaimStatus } from '@/generated/prisma/client';
import { inngest } from "@/lib/inngest";
import { prisma } from "@/lib/prisma";
import { captureSentryError } from "@/lib/sentry/capture-error";
import { hunterActivePath, hunterMarketplacePath } from "@/paths";

const claimBountySchema = z.object({
  ticketId: z.string().min(1, "Ticket ID is required"),
  proposalMessage: z
    .string()
    .max(2000, "Proposal must be under 2000 characters")
    .optional(),
});

export const claimBounty = async (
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
      message: "Claiming bounty",
      level: "info",
      data: { userId: user.id },
    });

    // Validate input
    const { ticketId, proposalMessage } = claimBountySchema.parse({
      ticketId: formData.get("ticketId"),
      proposalMessage: formData.get("proposalMessage") || undefined,
    });

    // Check if user has a hunter profile
    const hunterProfile = await prisma.hunterProfile.findUnique({
      where: { userId: user.id },
    });

    if (!hunterProfile) {
      return toActionState(
        "ERROR",
        "You must create a hunter profile to claim bounties"
      );
    }

    // Check if hunter is available
    if (!hunterProfile.isAvailable) {
      return toActionState(
        "ERROR",
        "You must set your status to available to claim new bounties"
      );
    }

    // Get the ticket
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        organization: true,
        bountyClaims: {
          where: {
            status: {
              in: [
                BountyClaimStatus.PENDING,
                BountyClaimStatus.ACTIVE,
                BountyClaimStatus.SUBMITTED,
              ],
            },
          },
        },
      },
    });

    if (!ticket) {
      return toActionState("ERROR", "Ticket not found");
    }

    // Verify ticket is public (only public tickets can be claimed by hunters)
    if (!ticket.isPublic) {
      return toActionState("ERROR", "This ticket is not available for bounty claims");
    }

    // Verify ticket is still OPEN
    if (ticket.status !== "OPEN") {
      return toActionState("ERROR", "This ticket is no longer open for claims");
    }

    // Check if user already has a claim on this ticket
    const existingClaim = await prisma.bountyClaim.findUnique({
      where: {
        ticketId_hunterProfileId: {
          ticketId,
          hunterProfileId: hunterProfile.id,
        },
      },
    });

    if (existingClaim) {
      const statusMessage = {
        [BountyClaimStatus.PENDING]: "You already have a pending claim on this bounty",
        [BountyClaimStatus.ACTIVE]: "You are already working on this bounty",
        [BountyClaimStatus.SUBMITTED]: "You have already submitted a solution for this bounty",
        [BountyClaimStatus.APPROVED]: "Your solution for this bounty was already approved",
        [BountyClaimStatus.REJECTED]: "Your previous claim was rejected. Please contact the organization.",
        [BountyClaimStatus.CANCELLED]: "You cancelled your previous claim. You may submit a new one.",
        [BountyClaimStatus.EXPIRED]: "Your previous claim expired. You may submit a new one.",
      };

      // Allow re-claiming if previous claim was cancelled or expired
      if (
        existingClaim.status !== BountyClaimStatus.CANCELLED &&
        existingClaim.status !== BountyClaimStatus.EXPIRED
      ) {
        return toActionState("ERROR", statusMessage[existingClaim.status]);
      }
    }

    // Check if user can claim bounties on this organization
    // Core Rule: "You cannot claim bounties on organizations where you are a member"
    const canClaim = await canUserClaimBounty({
      userId: user.id,
      organizationId: ticket.organizationId,
    });

    if (!canClaim) {
      return toActionState(
        "ERROR",
        "You cannot claim bounties from your own organization"
      );
    }

    // Calculate claim deadline (use ticket deadline or 7 days from now, whichever is sooner)
    const ticketDeadline = new Date(ticket.deadline);
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
    const claimDeadline = ticketDeadline < sevenDaysFromNow ? ticketDeadline : sevenDaysFromNow;

    // Create or update the claim
    let claimId: string;
    if (existingClaim) {
      // Update existing cancelled/expired claim
      const updatedClaim = await prisma.bountyClaim.update({
        where: { id: existingClaim.id },
        data: {
          status: BountyClaimStatus.ACTIVE, // Auto-approve for now
          proposalMessage,
          claimDeadline,
          solutionMessage: null,
          solutionUrl: null,
          submittedAt: null,
          reviewedAt: null,
          reviewedBy: null,
          reviewMessage: null,
        },
      });
      claimId = updatedClaim.id;
    } else {
      // Create new claim
      const newClaim = await prisma.bountyClaim.create({
        data: {
          ticketId,
          hunterProfileId: hunterProfile.id,
          status: BountyClaimStatus.ACTIVE, // Auto-approve for now
          proposalMessage,
          claimDeadline,
        },
      });
      claimId = newClaim.id;
    }

    // Update ticket status to IN_PROGRESS if it's the first active claim
    if (ticket.status === "OPEN") {
      await prisma.ticket.update({
        where: { id: ticketId },
        data: { status: "IN_PROGRESS" },
      });
    }

    // Send notification to org admins about new claim
    await inngest.send({
      name: "app/bounty.notification",
      data: {
        type: "new_claim",
        claimId,
        ticketId,
        organizationId: ticket.organizationId,
        hunterUserId: user.id,
      },
    });
  } catch (error) {
    captureSentryError(error, {
      userId: user.id,
      action: "claim-bounty",
      level: "error",
    });

    return fromErrorToActionState(error, formData);
  }

  revalidatePath(hunterMarketplacePath());
  revalidatePath(hunterActivePath());

  return toActionState("SUCCESS", "Bounty claimed successfully! You can now start working on it.");
};
