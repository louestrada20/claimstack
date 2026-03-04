"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Review } from "@/generated/prisma/browser"
import { cn } from "@/lib/utils"
import { ReviewCard } from "./review-card"

type ReviewListItem = Review & {
  reviewer: {
    id: string
    username: string
    firstName?: string | null
    lastName?: string | null
  }
  bountyClaim: {
    ticket: {
      id: string
      title: string
      bounty: number
    }
  }
}

type ReviewListProps = {
  reviews: ReviewListItem[]
  total: number
  showTicketInfo?: boolean
  onLoadMore?: () => void
  onSortChange?: (sort: "recent" | "highest" | "lowest") => void
  isLoading?: boolean
  className?: string
}

export function ReviewList({
  reviews,
  total,
  showTicketInfo = false,
  onLoadMore,
  onSortChange,
  isLoading = false,
  className,
}: ReviewListProps) {
  const [sortBy, setSortBy] = useState<"recent" | "highest" | "lowest">("recent")

  const handleSortChange = (value: string) => {
    const newSort = value as "recent" | "highest" | "lowest"
    setSortBy(newSort)
    onSortChange?.(newSort)
  }

  const hasMore = reviews.length < total

  if (reviews.length === 0) {
    return (
      <div className={cn("text-center py-8", className)}>
        <p className="text-muted-foreground">No reviews yet</p>
      </div>
    )
  }

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Showing {reviews.length} of {total} reviews
        </p>
        {onSortChange && (
          <Select value={sortBy} onValueChange={handleSortChange}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Most Recent</SelectItem>
              <SelectItem value="highest">Highest Rated</SelectItem>
              <SelectItem value="lowest">Lowest Rated</SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="space-y-3">
        {reviews.map((review) => (
          <ReviewCard
            key={review.id}
            review={review}
            showTicketInfo={showTicketInfo}
          />
        ))}
      </div>

      {hasMore && onLoadMore && (
        <div className="flex justify-center pt-4">
          <Button
            variant="outline"
            onClick={onLoadMore}
            disabled={isLoading}
          >
            {isLoading ? "Loading..." : "Load More"}
          </Button>
        </div>
      )}
    </div>
  )
}
