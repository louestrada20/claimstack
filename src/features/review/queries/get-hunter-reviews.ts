"use server"

import { ReviewType } from '@/generated/prisma/client'
import { prisma } from "@/lib/prisma"
import { ReviewListItem } from "../types"

type GetHunterReviewsOptions = {
  limit?: number
  offset?: number
  sortBy?: "recent" | "highest" | "lowest"
}

/**
 * Get reviews received by a hunter profile
 */
export async function getHunterReviews(
  hunterProfileId: string,
  options: GetHunterReviewsOptions = {}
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
        hunterProfileId,
        type: ReviewType.HUNTER_REVIEW,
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
        hunterProfileId,
        type: ReviewType.HUNTER_REVIEW,
        isVisible: true,
      },
    }),
  ])

  return { reviews, total }
}

/**
 * Get a single review by ID with full relations
 */
export async function getReviewById(reviewId: string) {
  return prisma.review.findUnique({
    where: { id: reviewId },
    include: {
      reviewer: {
        select: {
          id: true,
          username: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
      hunterProfile: {
        select: {
          id: true,
          displayName: true,
          avatarUrl: true,
          avgRating: true,
          totalReviews: true,
        },
      },
      organization: {
        select: {
          id: true,
          name: true,
          avgRating: true,
          totalReviews: true,
        },
      },
      bountyClaim: {
        include: {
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
  })
}
