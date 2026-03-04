"use client";

import { Bookmark, BookmarkCheck, Loader2 } from "lucide-react";
import { useActionState, useOptimistic } from "react";
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { toggleBookmark } from "../actions/toggle-bookmark";

type BookmarkButtonProps = {
  ticketId: string;
  isBookmarked: boolean;
  className?: string;
  variant?: "default" | "icon";
};

export function BookmarkButton({
  ticketId,
  isBookmarked: initialIsBookmarked,
  className,
  variant = "default",
}: BookmarkButtonProps) {
  const [_actionState, action, isPending] = useActionState(
    toggleBookmark,
    EMPTY_ACTION_STATE
  );

  // Use optimistic UI for immediate feedback
  const [optimisticIsBookmarked, setOptimisticIsBookmarked] = useOptimistic(
    initialIsBookmarked,
    (_current, newValue: boolean) => newValue
  );

  const handleClick = async () => {
    // Optimistically toggle the bookmark state
    setOptimisticIsBookmarked(!optimisticIsBookmarked);

    const formData = new FormData();
    formData.set("ticketId", ticketId);
    action(formData);
  };

  if (variant === "icon") {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleClick}
            disabled={isPending}
            className={cn(
              "h-8 w-8",
              optimisticIsBookmarked && "text-primary",
              className
            )}
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : optimisticIsBookmarked ? (
              <BookmarkCheck className="h-4 w-4 fill-current" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
            <span className="sr-only">
              {optimisticIsBookmarked ? "Remove bookmark" : "Save bounty"}
            </span>
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {optimisticIsBookmarked ? "Remove from saved" : "Save bounty"}
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Button
      variant={optimisticIsBookmarked ? "secondary" : "outline"}
      size="sm"
      onClick={handleClick}
      disabled={isPending}
      className={cn(className)}
    >
      {isPending ? (
        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
      ) : optimisticIsBookmarked ? (
        <BookmarkCheck className="h-4 w-4 mr-2 fill-current" />
      ) : (
        <Bookmark className="h-4 w-4 mr-2" />
      )}
      {optimisticIsBookmarked ? "Saved" : "Save"}
    </Button>
  );
}
