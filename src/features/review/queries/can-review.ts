"use server"

import { BountyClaimStatus, ReviewType } from '@/generated/prisma/client'
import { prisma } from "@/lib/prisma"
import { CanReviewResult } from "../types"

/**
 * Check if a user can leave a hunter review for a specific bounty claim
 * (Organization members reviewing hunters after bounty completion)
 */
export async function canReviewHunter(
  userId: string,
  bountyClaimId: string
): Promise<CanReviewResult> {
  const claim = await prisma.bountyClaim.findUnique({
    where: { id: bountyClaimId },
    include: {
      ticket: true,
      reviews: {
        where: { type: ReviewType.HUNTER_REVIEW },
      },
    },
  })

  if (!claim) {
    return { canReview: false, reason: "Bounty claim not found" }
  }

  // Check if claim is approved
  if (claim.status !== BountyClaimStatus.APPROVED) {
    return { canReview: false, reason: "Bounty must be completed to leave a review" }
  }

  // Check if user is a member of the organization
  const membership = await prisma.membership.findFirst({
    where: {
      userId,
      organizationId: claim.ticket.organizationId,
      isActive: true,
    },
  })

  if (!membership) {
    return { canReview: false, reason: "Only organization members can review hunters" }
  }

  // Check if a review already exists
  if (claim.reviews.length > 0) {
    return {
      canReview: false,
      reason: "A review has already been submitted for this bounty",
      existingReview: claim.reviews[0],
    }
  }

  return { canReview: true }
}

/**
 * Check if a hunter can leave an organization review for a specific bounty claim
 */
export async function canReviewOrganization(
  userId: string,
  bountyClaimId: string
): Promise<CanReviewResult> {
  const claim = await prisma.bountyClaim.findUnique({
    where: { id: bountyClaimId },
    include: {
      hunterProfile: true,
      reviews: {
        where: { type: ReviewType.ORGANIZATION_REVIEW },
      },
    },
  })

  if (!claim) {
    return { canReview: false, reason: "Bounty claim not found" }
  }

  // Check if claim is approved
  if (claim.status !== BountyClaimStatus.APPROVED) {
    return { canReview: false, reason: "Bounty must be completed to leave a review" }
  }

  // Check if user is the hunter who completed this bounty
  if (claim.hunterProfile.userId !== userId) {
    return { canReview: false, reason: "Only the hunter who completed this bounty can review the organization" }
  }

  // Check if a review already exists
  if (claim.reviews.length > 0) {
    return {
      canReview: false,
      reason: "You have already reviewed this organization for this bounty",
      existingReview: claim.reviews[0],
    }
  }

  return { canReview: true }
}

/**
 * Get all pending reviews for a user (bounties completed but not yet reviewed)
 */
export async function getPendingReviews(userId: string) {
  // Get claims the user can review as an organization member
  const memberOrgs = await prisma.membership.findMany({
    where: { userId, isActive: true },
    select: { organizationId: true },
  })

  const orgIds = memberOrgs.map((m) => m.organizationId)

  const pendingHunterReviews = await prisma.bountyClaim.findMany({
    where: {
      status: BountyClaimStatus.APPROVED,
      ticket: {
        organizationId: { in: orgIds },
      },
      reviews: {
        none: { type: ReviewType.HUNTER_REVIEW },
      },
    },
    include: {
      ticket: { select: { id: true, title: true, bounty: true, organizationId: true } },
      hunterProfile: { select: { id: true, displayName: true, avatarUrl: true } },
    },
    orderBy: { reviewedAt: "desc" },
    take: 10,
  })

  // Get claims the user completed as a hunter but hasn't reviewed the org
  const hunterProfile = await prisma.hunterProfile.findUnique({
    where: { userId },
  })

  let pendingOrgReviews: typeof pendingHunterReviews = []

  if (hunterProfile) {
    pendingOrgReviews = await prisma.bountyClaim.findMany({
      where: {
        hunterProfileId: hunterProfile.id,
        status: BountyClaimStatus.APPROVED,
        reviews: {
          none: { type: ReviewType.ORGANIZATION_REVIEW },
        },
      },
      include: {
        ticket: {
          select: {
            id: true,
            title: true,
            bounty: true,
            organizationId: true,
            organization: { select: { name: true } },
          },
        },
        hunterProfile: { select: { id: true, displayName: true, avatarUrl: true } },
      },
      orderBy: { reviewedAt: "desc" },
      take: 10,
    })
  }

  return {
    pendingHunterReviews,
    pendingOrgReviews,
  }
}
