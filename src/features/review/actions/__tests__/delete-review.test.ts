import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_ACTION_STATE } from '@/components/form/utils/to-action-state'
import { getAuthOrRedirect } from '@/features/auth/queries/get-auth-or-redirect'
import { ReviewType } from '@/generated/prisma/client'
import { prisma } from '@/lib/prisma'
import {
  createMockTicket,
  createMockUser,
} from '@/test/factories'
import { mockAuthContext } from '@/test/helpers'
import { asMock, asMockObject } from '@/test/types/mocks'
import { deleteReview } from '../delete-review'

// Mocks
vi.mock('@/features/auth/queries/get-auth-or-redirect', () => ({
  getAuthOrRedirect: vi.fn(),
}))
vi.mock('@/features/review/service/calculate-rating', () => ({
  updateHunterRating: vi.fn(),
  updateOrganizationRating: vi.fn(),
}))

// Helper to create form data
function createDeleteReviewFormData(reviewId: string) {
  const formData = new FormData()
  formData.set('reviewId', reviewId)
  return formData
}

describe('deleteReview', () => {
  const mockUser = createMockUser({ id: 'user-1' })
  const otherUser = createMockUser({ id: 'other-user-id' })
  const mockTicket = createMockTicket(mockUser.id, 'org-1', { id: 'ticket-1' })

  const mockReview = {
    id: 'review-1',
    type: ReviewType.HUNTER_REVIEW,
    reviewerId: mockUser.id,
    bountyClaimId: 'claim-1',
    hunterProfileId: 'hunter-profile-1',
    organizationId: null,
    rating: 5,
    title: 'Great work',
    comment: null,
    tags: [],
    isVisible: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    bountyClaim: {
      id: 'claim-1',
      ticket: mockTicket,
    },
  }

  beforeEach(() => {
    vi.clearAllMocks()
    asMock(getAuthOrRedirect).mockResolvedValue(
      mockAuthContext({ user: mockUser })
    )
  })

  it('should successfully delete own review (hunter review)', async () => {
    asMockObject(prisma.review).findUnique.mockResolvedValue(mockReview as any)
    asMockObject(prisma.review).delete.mockResolvedValue(mockReview as any)

    const formData = createDeleteReviewFormData('review-1')
    const result = await deleteReview(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('SUCCESS')
    expect(result.message).toContain('deleted successfully')
    expect(prisma.review.delete).toHaveBeenCalledWith({
      where: { id: 'review-1' },
    })
  })

  it('should successfully delete own review (organization review)', async () => {
    const orgReview = {
      ...mockReview,
      type: ReviewType.ORGANIZATION_REVIEW,
      hunterProfileId: null,
      organizationId: 'org-1',
    }

    asMockObject(prisma.review).findUnique.mockResolvedValue(orgReview as any)
    asMockObject(prisma.review).delete.mockResolvedValue(orgReview as any)

    const formData = createDeleteReviewFormData('review-1')
    const result = await deleteReview(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('SUCCESS')
    expect(prisma.review.delete).toHaveBeenCalled()
  })

  it('should return error when review not found', async () => {
    asMockObject(prisma.review).findUnique.mockResolvedValue(null)

    const formData = createDeleteReviewFormData('non-existent-review')
    const result = await deleteReview(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toBe('Review not found')
    expect(prisma.review.delete).not.toHaveBeenCalled()
  })

  it('should return error when trying to delete another user\'s review', async () => {
    asMock(getAuthOrRedirect).mockResolvedValue(
      mockAuthContext({ user: otherUser })
    )

    asMockObject(prisma.review).findUnique.mockResolvedValue(mockReview as any)

    const formData = createDeleteReviewFormData('review-1')
    const result = await deleteReview(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toBe('You can only delete your own reviews')
    expect(prisma.review.delete).not.toHaveBeenCalled()
  })

  it('should return error for missing reviewId', async () => {
    const formData = createDeleteReviewFormData('')
    const result = await deleteReview(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(prisma.review.delete).not.toHaveBeenCalled()
  })
})
