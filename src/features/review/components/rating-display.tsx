import { Star } from "lucide-react"
import { cn } from "@/lib/utils"

type RatingDisplayProps = {
  rating: number
  maxRating?: number
  size?: "sm" | "md" | "lg"
  showNumber?: boolean
  totalReviews?: number
  className?: string
}

const sizeClasses = {
  sm: "h-3 w-3",
  md: "h-4 w-4",
  lg: "h-5 w-5",
}

const textSizeClasses = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-base",
}

export function RatingDisplay({
  rating,
  maxRating = 5,
  size = "md",
  showNumber = true,
  totalReviews,
  className,
}: RatingDisplayProps) {
  const fullStars = Math.floor(rating)
  const hasHalfStar = rating - fullStars >= 0.5
  const emptyStars = maxRating - fullStars - (hasHalfStar ? 1 : 0)

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <div className="flex">
        {/* Full stars */}
        {Array.from({ length: fullStars }).map((_, i) => (
          <Star
            key={`full-${i}`}
            className={cn(sizeClasses[size], "fill-yellow-400 text-yellow-400")}
          />
        ))}

        {/* Half star */}
        {hasHalfStar && (
          <div className="relative">
            <Star className={cn(sizeClasses[size], "text-muted-foreground")} />
            <div className="absolute inset-0 overflow-hidden w-1/2">
              <Star
                className={cn(sizeClasses[size], "fill-yellow-400 text-yellow-400")}
              />
            </div>
          </div>
        )}

        {/* Empty stars */}
        {Array.from({ length: emptyStars }).map((_, i) => (
          <Star
            key={`empty-${i}`}
            className={cn(sizeClasses[size], "text-muted-foreground")}
          />
        ))}
      </div>

      {showNumber && (
        <span className={cn("text-muted-foreground", textSizeClasses[size])}>
          {rating.toFixed(1)}
        </span>
      )}

      {totalReviews !== undefined && (
        <span className={cn("text-muted-foreground", textSizeClasses[size])}>
          ({totalReviews} {totalReviews === 1 ? "review" : "reviews"})
        </span>
      )}
    </div>
  )
}

type RatingInputProps = {
  value: number
  onChange: (value: number) => void
  size?: "sm" | "md" | "lg"
  disabled?: boolean
  className?: string
}

export function RatingInput({
  value,
  onChange,
  size = "lg",
  disabled = false,
  className,
}: RatingInputProps) {
  return (
    <div className={cn("flex gap-1", className)}>
      {[1, 2, 3, 4, 5].map((rating) => (
        <button
          key={rating}
          type="button"
          onClick={() => !disabled && onChange(rating)}
          disabled={disabled}
          className={cn(
            "transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded",
            disabled && "cursor-not-allowed opacity-50"
          )}
          aria-label={`Rate ${rating} star${rating !== 1 ? "s" : ""}`}
        >
          <Star
            className={cn(
              sizeClasses[size],
              rating <= value
                ? "fill-yellow-400 text-yellow-400"
                : "text-muted-foreground hover:text-yellow-300"
            )}
          />
        </button>
      ))}
    </div>
  )
}
