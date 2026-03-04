import { BountyClaim, HunterProfile, Organization, Review, ReviewType, Ticket,User } from '@/generated/prisma/client'

// Review with all relations loaded
export type ReviewWithRelations = Review & {
  reviewer: Pick<User, "id" | "username" | "email" | "firstName" | "lastName">
  hunterProfile?: Pick<HunterProfile, "id" | "displayName" | "avatarUrl" | "avgRating" | "totalReviews"> | null
  organization?: Pick<Organization, "id" | "name" | "avgRating" | "totalReviews"> | null
  bountyClaim: BountyClaim & {
    ticket: Pick<Ticket, "id" | "title" | "bounty">
  }
}

// Review for display in lists (lighter version)
export type ReviewListItem = Review & {
  reviewer: Pick<User, "id" | "username" | "firstName" | "lastName">
  bountyClaim: {
    ticket: Pick<Ticket, "id" | "title" | "bounty">
  }
}

// Review statistics summary
export type ReviewStatistics = {
  averageRating: number | null
  totalReviews: number
  ratingDistribution: {
    1: number
    2: number
    3: number
    4: number
    5: number
  }
  tagCounts: Record<string, number>
}

// Predefined tags for reviews
export const HUNTER_REVIEW_TAGS = [
  "quality",
  "communication",
  "speed",
  "professionalism",
  "problem-solving",
  "attention-to-detail",
] as const

export const ORGANIZATION_REVIEW_TAGS = [
  "clear-requirements",
  "responsive",
  "fair-payment",
  "good-communication",
  "professional",
  "would-work-again",
] as const

export type HunterReviewTag = (typeof HUNTER_REVIEW_TAGS)[number]
export type OrganizationReviewTag = (typeof ORGANIZATION_REVIEW_TAGS)[number]

// Input types for creating reviews
export type CreateReviewInput = {
  bountyClaimId: string
  type: ReviewType
  rating: number
  title?: string
  comment?: string
  tags?: string[]
}

// Check if a review can be created
export type CanReviewResult = {
  canReview: boolean
  reason?: string
  existingReview?: Review | null
}

// Re-export the ReviewType enum for convenience
export { ReviewType }
