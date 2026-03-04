"use server"

import { ReviewType } from '@/generated/prisma/client'
import { prisma } from "@/lib/prisma"
import { ReviewListItem } from "../types"

type GetOrganizationReviewsOptions = {
  limit?: number
  offset?: number
  sortBy?: "recent" | "highest" | "lowest"
}

/**
 * Get reviews received by an organization from hunters
 */
export async function getOrganizationReviews(
  organizationId: string,
  options: GetOrganizationReviewsOptions = {}
): Promise<{ reviews: ReviewListItem[]; total: number }> {
  const { limit = 10, offset = 0, sortBy = "recent" } = options

  // Determine sort order
  const orderBy = {
    recent: { createdAt: "desc" as const },
    highest: { rating: "desc" as const },
    lowest: { rating: "asc" as const },
  }[sortBy]

  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where: {
        organizationId,
        type: ReviewType.ORGANIZATION_REVIEW,
        isVisible: true,
      },
      include: {
        reviewer: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true,
          },
        },
        bountyClaim: {
          select: {
            ticket: {
              select: {
                id: true,
                title: true,
                bounty: true,
              },
            },
          },
        },
      },
      orderBy,
      take: limit,
      skip: offset,
    }),
    prisma.review.count({
      where: {
        organizationId,
        type: ReviewType.ORGANIZATION_REVIEW,
        isVisible: true,
      },
    }),
  ])

  return { reviews, total }
}
