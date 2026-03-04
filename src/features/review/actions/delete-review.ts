"use server"

import * as Sentry from "@sentry/nextjs"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import {
  ActionState,
  fromErrorToActionState,
  toActionState,
} from "@/components/form/utils/to-action-state"
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect"
import {
  updateHunterRating,
  updateOrganizationRating,
} from "@/features/review/service/calculate-rating"
import { ReviewType } from '@/generated/prisma/client'
import { prisma } from "@/lib/prisma"
import { captureSentryError } from "@/lib/sentry/capture-error"
import { hunterProfilePath, ticketPath } from "@/paths"

const deleteReviewSchema = z.object({
  reviewId: z.string().min(1, "Review ID is required"),
})

export const deleteReview = async (
  _actionState: ActionState,
  formData: FormData
) => {
  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  })

  try {
    Sentry.addBreadcrumb({
      category: "review.action",
      message: "Deleting review",
      level: "info",
      data: { userId: user.id },
    })

    const { reviewId } = deleteReviewSchema.parse({
      reviewId: formData.get("reviewId"),
    })

    // Get the review
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
      include: {
        bountyClaim: {
          include: {
            ticket: true,
          },
        },
      },
    })

    if (!review) {
      return toActionState("ERROR", "Review not found")
    }

    // Only the reviewer can delete their own review
    if (review.reviewerId !== user.id) {
      return toActionState("ERROR", "You can only delete your own reviews")
    }

    // Store IDs before deletion for rating recalculation
    const hunterProfileId = review.hunterProfileId
    const organizationId = review.organizationId
    const reviewType = review.type

    // Delete the review
    await prisma.review.delete({
      where: { id: reviewId },
    })

    // Recalculate ratings after deletion
    if (reviewType === ReviewType.HUNTER_REVIEW && hunterProfileId) {
      await updateHunterRating(hunterProfileId)
    } else if (reviewType === ReviewType.ORGANIZATION_REVIEW && organizationId) {
      await updateOrganizationRating(organizationId)
    }

    Sentry.addBreadcrumb({
      category: "review.action",
      message: "Review deleted successfully",
      level: "info",
      data: { reviewId },
    })
  } catch (error) {
    captureSentryError(error, {
      userId: user.id,
      action: "delete-review",
      level: "error",
    })

    return fromErrorToActionState(error, formData)
  }

  revalidatePath(ticketPath("[ticketId]"))
  revalidatePath(hunterProfilePath())

  return toActionState("SUCCESS", "Review deleted successfully")
}
