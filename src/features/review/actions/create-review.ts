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
import { HUNTER_REVIEW_TAGS, ORGANIZATION_REVIEW_TAGS } from "@/features/review/types"
import { BountyClaimStatus, ReviewType } from '@/generated/prisma/client'
import { inngest } from "@/lib/inngest"
import { prisma } from "@/lib/prisma"
import { captureSentryError } from "@/lib/sentry/capture-error"
import { hunterProfilePath, ticketPath } from "@/paths"

const createReviewSchema = z.object({
  bountyClaimId: z.string().min(1, "Bounty claim ID is required"),
  type: z.nativeEnum(ReviewType),
  rating: z.coerce.number().int().min(1, "Rating must be at least 1").max(5, "Rating must be at most 5"),
  title: z.string().max(200, "Title must be under 200 characters").optional(),
  comment: z.string().max(2000, "Comment must be under 2000 characters").optional(),
  tags: z.array(z.string()).max(6, "Maximum 6 tags allowed").optional(),
})

export const createReview = async (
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
      message: "Creating review",
      level: "info",
      data: { userId: user.id },
    })

    // Parse and validate input
    const tagsInput = formData.get("tags")
    const tags = tagsInput ? String(tagsInput).split(",").filter(Boolean) : []

    const data = createReviewSchema.parse({
      bountyClaimId: formData.get("bountyClaimId"),
      type: formData.get("type"),
      rating: formData.get("rating"),
      title: formData.get("title") || undefined,
      comment: formData.get("comment") || undefined,
      tags: tags.length > 0 ? tags : undefined,
    })

    // Validate tags based on review type
    if (data.tags && data.tags.length > 0) {
      const validTags = data.type === ReviewType.HUNTER_REVIEW
        ? HUNTER_REVIEW_TAGS
        : ORGANIZATION_REVIEW_TAGS

      const invalidTags = data.tags.filter(
        (tag) => !validTags.includes(tag as never)
      )
      if (invalidTags.length > 0) {
        return toActionState("ERROR", `Invalid tags: ${invalidTags.join(", ")}`)
      }
    }

    // Get the bounty claim with relations
    const claim = await prisma.bountyClaim.findUnique({
      where: { id: data.bountyClaimId },
      include: {
        ticket: {
          include: {
            organization: true,
          },
        },
        hunterProfile: {
          include: {
            user: true,
          },
        },
        reviews: true,
      },
    })

    if (!claim) {
      return toActionState("ERROR", "Bounty claim not found")
    }

    // Verify the claim is approved (only completed bounties can be reviewed)
    if (claim.status !== BountyClaimStatus.APPROVED) {
      return toActionState(
        "ERROR",
        "Only approved bounty claims can be reviewed"
      )
    }

    // Verify authorization based on review type
    if (data.type === ReviewType.HUNTER_REVIEW) {
      // Organization member reviewing a hunter
      const membership = await prisma.membership.findFirst({
        where: {
          userId: user.id,
          organizationId: claim.ticket.organizationId,
          isActive: true,
        },
      })

      if (!membership) {
        return toActionState(
          "ERROR",
          "Only organization members can review hunters"
        )
      }
    } else if (data.type === ReviewType.ORGANIZATION_REVIEW) {
      // Hunter reviewing an organization
      if (claim.hunterProfile.userId !== user.id) {
        return toActionState(
          "ERROR",
          "Only the hunter who completed this bounty can review the organization"
        )
      }
    }

    // Check if a review of this type already exists for this claim
    const existingReview = claim.reviews.find((r) => r.type === data.type)
    if (existingReview) {
      return toActionState(
        "ERROR",
        `A ${data.type === ReviewType.HUNTER_REVIEW ? "hunter" : "organization"} review already exists for this bounty`
      )
    }

    // Create the review
    const review = await prisma.review.create({
      data: {
        type: data.type,
        reviewerId: user.id,
        bountyClaimId: data.bountyClaimId,
        hunterProfileId:
          data.type === ReviewType.HUNTER_REVIEW
            ? claim.hunterProfileId
            : null,
        organizationId:
          data.type === ReviewType.ORGANIZATION_REVIEW
            ? claim.ticket.organizationId
            : null,
        rating: data.rating,
        title: data.title || null,
        comment: data.comment || null,
        tags: data.tags || [],
      },
    })

    // Update the denormalized rating stats
    if (data.type === ReviewType.HUNTER_REVIEW) {
      await updateHunterRating(claim.hunterProfileId)
    } else {
      await updateOrganizationRating(claim.ticket.organizationId)
    }

    // Send notification to the reviewed party
    const notificationType =
      data.type === ReviewType.HUNTER_REVIEW
        ? "REVIEW_RECEIVED"
        : "ORG_REVIEW_RECEIVED"

    const recipientUserId =
      data.type === ReviewType.HUNTER_REVIEW
        ? claim.hunterProfile.userId
        : null // For org reviews, we'd need to notify org admins

    if (recipientUserId) {
      await inngest.send({
        name: "app/review.notification",
        data: {
          type: notificationType,
          reviewId: review.id,
          recipientUserId,
          reviewerName: user.username,
          rating: data.rating,
          ticketTitle: claim.ticket.title,
        },
      })
    }

    Sentry.addBreadcrumb({
      category: "review.action",
      message: "Review created successfully",
      level: "info",
      data: {
        reviewId: review.id,
        type: data.type,
        rating: data.rating,
      },
    })
  } catch (error) {
    captureSentryError(error, {
      userId: user.id,
      action: "create-review",
      level: "error",
    })

    return fromErrorToActionState(error, formData)
  }

  // Revalidate relevant paths
  revalidatePath(ticketPath("[ticketId]"))
  revalidatePath(hunterProfilePath())

  return toActionState("SUCCESS", "Review submitted successfully")
}
