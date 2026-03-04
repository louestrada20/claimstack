import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import { ReviewStatistics } from "../types"
import { RatingDisplay } from "./rating-display"

type ReviewSummaryProps = {
  statistics: ReviewStatistics
  title?: string
  className?: string
}

export function ReviewSummary({
  statistics,
  title = "Reviews",
  className,
}: ReviewSummaryProps) {
  const { averageRating, totalReviews, ratingDistribution, tagCounts } = statistics

  if (totalReviews === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="text-lg">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No reviews yet</p>
        </CardContent>
      </Card>
    )
  }

  // Get top tags (sorted by count)
  const topTags = Object.entries(tagCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 6)

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Overall Rating */}
        <div className="flex items-center gap-4">
          <div className="text-center">
            <div className="text-4xl font-bold">
              {averageRating?.toFixed(1) ?? "—"}
            </div>
            <div className="text-xs text-muted-foreground">out of 5</div>
          </div>
          <div className="flex flex-col gap-1">
            <RatingDisplay
              rating={averageRating ?? 0}
              size="lg"
              showNumber={false}
            />
            <span className="text-sm text-muted-foreground">
              {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
            </span>
          </div>
        </div>

        {/* Rating Distribution */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Rating Distribution</h4>
          {([5, 4, 3, 2, 1] as const).map((rating) => {
            const count = ratingDistribution[rating]
            const percentage = totalReviews > 0 ? (count / totalReviews) * 100 : 0

            return (
              <div key={rating} className="flex items-center gap-2 text-sm">
                <span className="w-6 text-right">{rating}★</span>
                <Progress value={percentage} className="h-2 flex-1" />
                <span className="w-8 text-right text-muted-foreground">
                  {count}
                </span>
              </div>
            )
          })}
        </div>

        {/* Top Tags */}
        {topTags.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium">Common Highlights</h4>
            <div className="flex flex-wrap gap-2">
              {topTags.map(([tag, count]) => (
                <Badge
                  key={tag}
                  variant="outline"
                  className="text-xs"
                >
                  {formatTag(tag)} ({count})
                </Badge>
              ))}
            </div>
          </div>
        )}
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

type CompactRatingSummaryProps = {
  averageRating: number | null
  totalReviews: number
  className?: string
}

/**
 * Compact version for displaying in cards/lists
 */
export function CompactRatingSummary({
  averageRating,
  totalReviews,
  className,
}: CompactRatingSummaryProps) {
  if (totalReviews === 0) {
    return (
      <span className={cn("text-sm text-muted-foreground", className)}>
        No reviews yet
      </span>
    )
  }

  return (
    <RatingDisplay
      rating={averageRating ?? 0}
      size="sm"
      totalReviews={totalReviews}
      className={className}
    />
  )
}
