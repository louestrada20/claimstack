import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_ACTION_STATE } from '@/components/form/utils/to-action-state'
import { getAuthOrRedirect } from '@/features/auth/queries/get-auth-or-redirect'
import { BountyClaimStatus, ReviewType } from '@/generated/prisma/client'
import { inngest } from '@/lib/inngest'
import { prisma } from '@/lib/prisma'
import {
  createMockBountyClaim,
  createMockHunterProfile,
  createMockOrganization,
  createMockTicket,
  createMockUser,
} from '@/test/factories'
import { mockAuthContext } from '@/test/helpers'
import { asMock, asMockObject } from '@/test/types/mocks'
import { createReview } from '../create-review'

// Mocks
vi.mock('@/features/auth/queries/get-auth-or-redirect', () => ({
  getAuthOrRedirect: vi.fn(),
}))
vi.mock('@/lib/inngest', () => ({
  inngest: { send: vi.fn().mockResolvedValue({ ids: ['event-1'] }) },
}))
vi.mock('@/features/review/service/calculate-rating', () => ({
  updateHunterRating: vi.fn(),
  updateOrganizationRating: vi.fn(),
}))

// Helper to create form data for review
function createReviewFormData(overrides: Partial<{
  bountyClaimId: string
  type: string
  rating: string
  title: string
  comment: string
  tags: string
}> = {}) {
  const formData = new FormData()
  formData.set('bountyClaimId', overrides.bountyClaimId ?? 'claim-1')
  formData.set('type', overrides.type ?? 'HUNTER_REVIEW')
  formData.set('rating', overrides.rating ?? '5')
  if (overrides.title !== undefined) formData.set('title', overrides.title)
  if (overrides.comment !== undefined) formData.set('comment', overrides.comment)
  if (overrides.tags !== undefined) formData.set('tags', overrides.tags)
  return formData
}

describe('createReview', () => {
  const orgOwner = createMockUser({ id: 'org-owner-id' })
  const hunterUser = createMockUser({ id: 'hunter-user-id' })
  const organization = createMockOrganization({ id: 'org-1' })
  const hunterProfile = createMockHunterProfile(hunterUser.id, { id: 'hunter-profile-1' })
  const ticket = createMockTicket(orgOwner.id, organization.id, { id: 'ticket-1' })
  const approvedClaim = createMockBountyClaim(ticket.id, hunterProfile.id, {
    id: 'claim-1',
    status: BountyClaimStatus.APPROVED,
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('hunter reviews (organization reviewing hunter)', () => {
    beforeEach(() => {
      // Setup auth as org member
      const authContext = mockAuthContext({
        user: orgOwner,
        activeOrganization: {
          ...organization,
          membershipByUser: {
            userId: orgOwner.id,
            organizationId: organization.id,
            isActive: true,
            membershipRole: 'ADMIN',
            joinedAt: new Date(),
            canDeleteTicket: true,
            canUpdateTicket: true,
            canResolveTickets: true,
          },
          _count: { memberships: 1 },
        },
      })
      asMock(getAuthOrRedirect).mockResolvedValue(authContext)
    })

    it('should successfully create a hunter review', async () => {
      asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
        ...approvedClaim,
        ticket: { ...ticket, organization, organizationId: organization.id },
        hunterProfile: { ...hunterProfile, user: hunterUser },
        reviews: [],
      } as any)

      asMockObject(prisma.membership).findFirst.mockResolvedValue({
        userId: orgOwner.id,
        organizationId: organization.id,
        isActive: true,
        membershipRole: 'ADMIN',
      } as any)

      asMockObject(prisma.review).create.mockResolvedValue({
        id: 'review-1',
        type: ReviewType.HUNTER_REVIEW,
        reviewerId: orgOwner.id,
        bountyClaimId: approvedClaim.id,
        hunterProfileId: hunterProfile.id,
        organizationId: null,
        rating: 5,
        title: 'Excellent work',
        comment: 'Great job!',
        tags: ['quality', 'communication'],
        isVisible: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      const formData = createReviewFormData({
        bountyClaimId: approvedClaim.id,
        type: 'HUNTER_REVIEW',
        rating: '5',
        title: 'Excellent work',
        comment: 'Great job!',
        tags: 'quality,communication',
      })

      const result = await createReview(EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('SUCCESS')
      expect(result.message).toContain('Review submitted')
      expect(prisma.review.create).toHaveBeenCalled()
      expect(inngest.send).toHaveBeenCalledWith({
        name: 'app/review.notification',
        data: expect.objectContaining({
          type: 'REVIEW_RECEIVED',
          recipientUserId: hunterUser.id,
        }),
      })
    })

    it('should return error when claim not found', async () => {
      asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue(null)

      const formData = createReviewFormData({
        bountyClaimId: 'non-existent-claim',
      })

      const result = await createReview(EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('ERROR')
      expect(result.message).toBe('Bounty claim not found')
    })

    it('should return error when claim is not approved', async () => {
      asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
        ...approvedClaim,
        status: BountyClaimStatus.ACTIVE,
        ticket: { ...ticket, organization, organizationId: organization.id },
        hunterProfile: { ...hunterProfile, user: hunterUser },
        reviews: [],
      } as any)

      const formData = createReviewFormData()

      const result = await createReview(EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('ERROR')
      expect(result.message).toContain('Only approved bounty claims')
    })

    it('should return error when user is not org member', async () => {
      asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
        ...approvedClaim,
        ticket: { ...ticket, organization, organizationId: organization.id },
        hunterProfile: { ...hunterProfile, user: hunterUser },
        reviews: [],
      } as any)

      asMockObject(prisma.membership).findFirst.mockResolvedValue(null)

      const formData = createReviewFormData()

      const result = await createReview(EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('ERROR')
      expect(result.message).toContain('Only organization members can review hunters')
    })

    it('should return error when hunter review already exists', async () => {
      asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
        ...approvedClaim,
        ticket: { ...ticket, organization, organizationId: organization.id },
        hunterProfile: { ...hunterProfile, user: hunterUser },
        reviews: [{ id: 'existing-review', type: ReviewType.HUNTER_REVIEW }],
      } as any)

      asMockObject(prisma.membership).findFirst.mockResolvedValue({
        userId: orgOwner.id,
        organizationId: organization.id,
        isActive: true,
      } as any)

      const formData = createReviewFormData()

      const result = await createReview(EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('ERROR')
      expect(result.message).toContain('hunter review already exists')
    })
  })

  describe('organization reviews (hunter reviewing organization)', () => {
    beforeEach(() => {
      // Setup auth as hunter
      const authContext = mockAuthContext({
        user: hunterUser,
      })
      asMock(getAuthOrRedirect).mockResolvedValue(authContext)
    })

    it('should successfully create an organization review', async () => {
      asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
        ...approvedClaim,
        ticket: { ...ticket, organization, organizationId: organization.id },
        hunterProfile: { ...hunterProfile, user: hunterUser, userId: hunterUser.id },
        reviews: [],
      } as any)

      asMockObject(prisma.review).create.mockResolvedValue({
        id: 'review-2',
        type: ReviewType.ORGANIZATION_REVIEW,
        reviewerId: hunterUser.id,
        bountyClaimId: approvedClaim.id,
        hunterProfileId: null,
        organizationId: organization.id,
        rating: 4,
        title: 'Good experience',
        comment: null,
        tags: ['clear-requirements', 'responsive'],
        isVisible: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      const formData = createReviewFormData({
        bountyClaimId: approvedClaim.id,
        type: 'ORGANIZATION_REVIEW',
        rating: '4',
        title: 'Good experience',
        tags: 'clear-requirements,responsive',
      })

      const result = await createReview(EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('SUCCESS')
      expect(prisma.review.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          type: ReviewType.ORGANIZATION_REVIEW,
          organizationId: organization.id,
          hunterProfileId: null,
        }),
      })
    })

    it('should return error when non-hunter tries to review organization', async () => {
      // Setup auth as different user
      const otherUser = createMockUser({ id: 'other-user-id' })
      asMock(getAuthOrRedirect).mockResolvedValue(
        mockAuthContext({ user: otherUser })
      )

      asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
        ...approvedClaim,
        ticket: { ...ticket, organization, organizationId: organization.id },
        hunterProfile: { ...hunterProfile, user: hunterUser, userId: hunterUser.id },
        reviews: [],
      } as any)

      const formData = createReviewFormData({
        type: 'ORGANIZATION_REVIEW',
      })

      const result = await createReview(EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('ERROR')
      expect(result.message).toContain('Only the hunter who completed this bounty')
    })
  })

  describe('validation', () => {
    beforeEach(() => {
      asMock(getAuthOrRedirect).mockResolvedValue(
        mockAuthContext({ user: orgOwner })
      )
    })

    it('should return error for missing bountyClaimId', async () => {
      const formData = createReviewFormData({ bountyClaimId: '' })

      const result = await createReview(EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('ERROR')
    })

    it('should return error for invalid rating (too low)', async () => {
      const formData = createReviewFormData({ rating: '0' })

      const result = await createReview(EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('ERROR')
    })

    it('should return error for invalid rating (too high)', async () => {
      const formData = createReviewFormData({ rating: '6' })

      const result = await createReview(EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('ERROR')
    })

    it('should return error for title exceeding max length', async () => {
      const formData = createReviewFormData({ title: 'a'.repeat(201) })

      const result = await createReview(EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('ERROR')
    })

    it('should return error for invalid tags', async () => {
      asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
        ...approvedClaim,
        ticket: { ...ticket, organization, organizationId: organization.id },
        hunterProfile: { ...hunterProfile, user: hunterUser },
        reviews: [],
      } as any)

      asMockObject(prisma.membership).findFirst.mockResolvedValue({
        userId: orgOwner.id,
        organizationId: organization.id,
        isActive: true,
      } as any)

      const formData = createReviewFormData({
        tags: 'invalid-tag-1,invalid-tag-2',
      })

      const result = await createReview(EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('ERROR')
      expect(result.message).toContain('Invalid tags')
    })
  })
})
