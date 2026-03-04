"use client"

import { useState, useTransition } from "react"
import { ReviewList } from "@/features/review/components/review-list"
import { getHunterReviews } from "@/features/review/queries/get-hunter-reviews"
import { ReviewListItem } from "@/features/review/types"

type HunterReviewsListProps = {
  hunterProfileId: string
  initialReviews: ReviewListItem[]
  initialTotal: number
}

export function HunterReviewsList({
  hunterProfileId,
  initialReviews,
  initialTotal,
}: HunterReviewsListProps) {
  const [reviews, setReviews] = useState(initialReviews)
  const [total, setTotal] = useState(initialTotal)
  const [sortBy, setSortBy] = useState<"recent" | "highest" | "lowest">("recent")
  const [isPending, startTransition] = useTransition()

  const handleLoadMore = () => {
    startTransition(async () => {
      const result = await getHunterReviews(hunterProfileId, {
        limit: 10,
        offset: reviews.length,
        sortBy,
      })
      setReviews((prev) => [...prev, ...result.reviews])
      setTotal(result.total)
    })
  }

  const handleSortChange = (newSort: "recent" | "highest" | "lowest") => {
    setSortBy(newSort)
    startTransition(async () => {
      const result = await getHunterReviews(hunterProfileId, {
        limit: 10,
        offset: 0,
        sortBy: newSort,
      })
      setReviews(result.reviews)
      setTotal(result.total)
    })
  }

  return (
    <ReviewList
      reviews={reviews}
      total={total}
      showTicketInfo
      onLoadMore={handleLoadMore}
      onSortChange={handleSortChange}
      isLoading={isPending}
    />
  )
}
