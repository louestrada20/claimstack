import { formatDistanceToNow } from "date-fns"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Review } from "@/generated/prisma/browser"
import { cn } from "@/lib/utils"
import { RatingDisplay } from "./rating-display"

type ReviewCardProps = {
  review: Review & {
    reviewer: {
      id: string
      username: string
      firstName?: string | null
      lastName?: string | null
    }
    bountyClaim?: {
      ticket: {
        id: string
        title: string
        bounty: number
      }
    }
  }
  showTicketInfo?: boolean
  className?: string
}

export function ReviewCard({
  review,
  showTicketInfo = false,
  className,
}: ReviewCardProps) {
  const reviewerName = review.reviewer.firstName && review.reviewer.lastName
    ? `${review.reviewer.firstName} ${review.reviewer.lastName}`
    : review.reviewer.username

  return (
    <Card className={cn("", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <RatingDisplay rating={review.rating} size="md" showNumber={false} />
              <span className="font-medium">{review.rating}/5</span>
            </div>
            {review.title && (
              <h4 className="font-semibold text-foreground">{review.title}</h4>
            )}
          </div>
          <span className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}
          </span>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {review.comment && (
          <p className="text-sm text-muted-foreground mb-3">{review.comment}</p>
        )}

        {review.tags && review.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {review.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs">
                {formatTag(tag)}
              </Badge>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>By {reviewerName}</span>
          {showTicketInfo && review.bountyClaim && (
            <span className="truncate max-w-[200px]">
              for &quot;{review.bountyClaim.ticket.title}&quot;
            </span>
          )}
        </div>
      </CardContent>
    </Card>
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
