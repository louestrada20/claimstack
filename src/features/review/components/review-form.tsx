"use client"

import { Check } from "lucide-react"
import { useActionState, useState } from "react"
import { FieldError } from "@/components/form/field-error"
import { Form } from "@/components/form/form"
import { SubmitButton } from "@/components/form/submit-button"
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ReviewType } from "@/generated/prisma/browser"
import { cn } from "@/lib/utils"
import { createReview } from "../actions/create-review"
import { HUNTER_REVIEW_TAGS, ORGANIZATION_REVIEW_TAGS } from "../types"
import { RatingInput } from "./rating-display"

type ReviewFormProps = {
  bountyClaimId: string
  reviewType: ReviewType
  ticketTitle?: string
  targetName?: string // Hunter name or Organization name
  onSuccess?: () => void
  className?: string
}

export function ReviewForm({
  bountyClaimId,
  reviewType,
  ticketTitle,
  targetName,
  onSuccess,
  className,
}: ReviewFormProps) {
  const [actionState, action] = useActionState(createReview, EMPTY_ACTION_STATE)
  const [rating, setRating] = useState(0)
  const [selectedTags, setSelectedTags] = useState<string[]>([])

  const availableTags =
    reviewType === ReviewType.HUNTER_REVIEW
      ? HUNTER_REVIEW_TAGS
      : ORGANIZATION_REVIEW_TAGS

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag)
        ? prev.filter((t) => t !== tag)
        : prev.length < 6
          ? [...prev, tag]
          : prev
    )
  }

  const handleSuccess = () => {
    setRating(0)
    setSelectedTags([])
    onSuccess?.()
  }

  const reviewTypeLabel =
    reviewType === ReviewType.HUNTER_REVIEW ? "hunter" : "organization"

  return (
    <div className={cn("space-y-6", className)}>
      <Form
        action={action}
        actionState={actionState}
        onSuccess={handleSuccess}
      >
        <input type="hidden" name="bountyClaimId" value={bountyClaimId} />
      <input type="hidden" name="type" value={reviewType} />
      <input type="hidden" name="rating" value={rating} />
      <input type="hidden" name="tags" value={selectedTags.join(",")} />

      {/* Header */}
      <div>
        <h3 className="text-lg font-semibold">
          Review {targetName || `this ${reviewTypeLabel}`}
        </h3>
        {ticketTitle && (
          <p className="text-sm text-muted-foreground">
            For bounty: &quot;{ticketTitle}&quot;
          </p>
        )}
      </div>

      {/* Rating */}
      <div className="space-y-2">
        <Label>
          Rating <span className="text-destructive">*</span>
        </Label>
        <RatingInput value={rating} onChange={setRating} size="lg" />
        <FieldError actionState={actionState} name="rating" />
        {rating === 0 && (
          <p className="text-xs text-muted-foreground">
            Click on a star to rate
          </p>
        )}
      </div>

      {/* Title (optional) */}
      <div className="space-y-2">
        <Label htmlFor="title">Title (optional)</Label>
        <Input
          id="title"
          name="title"
          placeholder="Summarize your experience"
          maxLength={200}
          defaultValue={
            (actionState.payload?.get("title") as string) ?? ""
          }
        />
        <FieldError actionState={actionState} name="title" />
      </div>

      {/* Comment (optional) */}
      <div className="space-y-2">
        <Label htmlFor="comment">Comment (optional)</Label>
        <Textarea
          id="comment"
          name="comment"
          placeholder={`Share details about your experience working with this ${reviewTypeLabel}...`}
          rows={4}
          maxLength={2000}
          defaultValue={
            (actionState.payload?.get("comment") as string) ?? ""
          }
        />
        <FieldError actionState={actionState} name="comment" />
      </div>

      {/* Tags */}
      <div className="space-y-2">
        <Label>Highlights (optional, select up to 6)</Label>
        <div className="flex flex-wrap gap-2">
          {availableTags.map((tag) => {
            const isSelected = selectedTags.includes(tag)
            return (
              <Badge
                key={tag}
                variant={isSelected ? "default" : "outline"}
                className={cn(
                  "cursor-pointer transition-colors",
                  isSelected && "bg-primary"
                )}
                onClick={() => toggleTag(tag)}
              >
                {isSelected && <Check className="h-3 w-3 mr-1" />}
                {formatTag(tag)}
              </Badge>
            )
          })}
        </div>
        <FieldError actionState={actionState} name="tags" />
      </div>

        <SubmitButton label="Submit Review" />
      </Form>
    </div>
  )
}

/**
 * Format a tag slug into a readable label
 */
function formatTag(tag: string): string {
  return tag
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")
}
