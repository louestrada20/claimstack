"use server"

import { ReviewType } from '@/generated/prisma/client'
import { prisma } from "@/lib/prisma"
import { ReviewStatistics } from "../types"

/**
 * Get review statistics for a hunter profile
 */
export async function getHunterReviewStatistics(
  hunterProfileId: string
): Promise<ReviewStatistics> {
  const reviews = await prisma.review.findMany({
    where: {
      hunterProfileId,
      type: ReviewType.HUNTER_REVIEW,
      isVisible: true,
    },
    select: {
      rating: true,
      tags: true,
    },
  })

  return calculateStatistics(reviews)
}

/**
 * Get review statistics for an organization
 */
export async function getOrganizationReviewStatistics(
  organizationId: string
): Promise<ReviewStatistics> {
  const reviews = await prisma.review.findMany({
    where: {
      organizationId,
      type: ReviewType.ORGANIZATION_REVIEW,
      isVisible: true,
    },
    select: {
      rating: true,
      tags: true,
    },
  })

  return calculateStatistics(reviews)
}

/**
 * Calculate statistics from a list of reviews
 */
function calculateStatistics(
  reviews: Array<{ rating: number; tags: string[] }>
): ReviewStatistics {
  const totalReviews = reviews.length

  if (totalReviews === 0) {
    return {
      averageRating: null,
      totalReviews: 0,
      ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      tagCounts: {},
    }
  }

  // Calculate average rating
  const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0)
  const averageRating = Math.round((totalRating / totalReviews) * 10) / 10

  // Calculate rating distribution
  const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  for (const review of reviews) {
    const rating = review.rating as 1 | 2 | 3 | 4 | 5
    ratingDistribution[rating]++
  }

  // Calculate tag counts
  const tagCounts: Record<string, number> = {}
  for (const review of reviews) {
    for (const tag of review.tags) {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1
    }
  }

  return {
    averageRating,
    totalReviews,
    ratingDistribution,
    tagCounts,
  }
}
