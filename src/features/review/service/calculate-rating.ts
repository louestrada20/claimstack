import { ReviewType } from '@/generated/prisma/client'
import { prisma } from "@/lib/prisma"

/**
 * Recalculates and updates the average rating for a hunter profile
 * based on all visible reviews they have received.
 */
export async function updateHunterRating(hunterProfileId: string): Promise<void> {
  const result = await prisma.review.aggregate({
    where: {
      hunterProfileId,
      isVisible: true,
      type: ReviewType.HUNTER_REVIEW,
    },
    _avg: {
      rating: true,
    },
    _count: {
      rating: true,
    },
  })

  await prisma.hunterProfile.update({
    where: { id: hunterProfileId },
    data: {
      avgRating: result._avg.rating,
      totalReviews: result._count.rating,
    },
  })
}

/**
 * Recalculates and updates the average rating for an organization
 * based on all visible reviews they have received from hunters.
 */
export async function updateOrganizationRating(organizationId: string): Promise<void> {
  const result = await prisma.review.aggregate({
    where: {
      organizationId,
      isVisible: true,
      type: ReviewType.ORGANIZATION_REVIEW,
    },
    _avg: {
      rating: true,
    },
    _count: {
      rating: true,
    },
  })

  await prisma.organization.update({
    where: { id: organizationId },
    data: {
      avgRating: result._avg.rating,
      totalReviews: result._count.rating,
    },
  })
}
