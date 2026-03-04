import { BountyBookmark, BountyClaim, BountyClaimStatus, HunterProfile, User } from '@/generated/prisma/client'

let hunterProfileIdCounter = 1
let bountyClaimIdCounter = 1
let bookmarkIdCounter = 1

export const createMockHunterProfile = (
  userId: string,
  overrides: Partial<HunterProfile> = {}
): HunterProfile => {
  const id = `hunter-profile-${hunterProfileIdCounter++}`

  return {
    id,
    userId,
    displayName: `Hunter ${hunterProfileIdCounter}`,
    bio: 'A skilled bounty hunter',
    headline: 'Full-stack developer',
    avatarUrl: null,
    portfolioUrl: null,
    githubUrl: null,
    skills: ['typescript', 'react', 'nodejs'],
    isAvailable: true,
    totalBounties: 0,
    totalEarnedCents: 0,
    stripeAccountId: null,
    stripePayoutsEnabled: false,
    stripeOnboardingComplete: false,
    avgRating: null,
    totalReviews: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

export const createMockBountyClaim = (
  ticketId: string,
  hunterProfileId: string,
  overrides: Partial<BountyClaim> = {}
): BountyClaim => {
  const id = `bounty-claim-${bountyClaimIdCounter++}`

  return {
    id,
    ticketId,
    hunterProfileId,
    status: BountyClaimStatus.PENDING,
    proposalMessage: 'I can help solve this issue',
    claimDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
    solutionMessage: null,
    solutionUrl: null,
    submittedAt: null,
    reviewedAt: null,
    reviewedBy: null,
    reviewMessage: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

export const createActiveBountyClaim = (
  ticketId: string,
  hunterProfileId: string,
  overrides: Partial<BountyClaim> = {}
): BountyClaim => {
  return createMockBountyClaim(ticketId, hunterProfileId, {
    status: BountyClaimStatus.ACTIVE,
    ...overrides,
  })
}

export const createSubmittedBountyClaim = (
  ticketId: string,
  hunterProfileId: string,
  overrides: Partial<BountyClaim> = {}
): BountyClaim => {
  return createMockBountyClaim(ticketId, hunterProfileId, {
    status: BountyClaimStatus.SUBMITTED,
    solutionMessage: 'Here is my solution',
    solutionUrl: 'https://github.com/example/pr/123',
    submittedAt: new Date(),
    ...overrides,
  })
}

export const createMockBountyBookmark = (
  hunterProfileId: string,
  ticketId: string,
  overrides: Partial<BountyBookmark> = {}
): BountyBookmark => {
  const id = `bookmark-${bookmarkIdCounter++}`

  return {
    id,
    hunterProfileId,
    ticketId,
    notes: null,
    createdAt: new Date(),
    ...overrides,
  }
}

export type MockHunterProfileWithUser = HunterProfile & {
  user: User
}

export type MockBountyClaimWithRelations = BountyClaim & {
  hunterProfile: MockHunterProfileWithUser
  ticket?: {
    id: string
    organizationId: string
    bounty: number
    title: string
    status: string
    bountyClaims?: BountyClaim[]
  }
}
