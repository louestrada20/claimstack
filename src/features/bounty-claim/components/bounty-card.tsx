"use client";

import { Building2, Clock, DollarSign, Star, Users } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AvailableBounty } from "@/features/bounty-claim/queries";
import { SearchableBounty } from "@/features/bounty-claim/queries/search-bounties";
import { hunterBountyPath } from "@/paths";
import { fromCent } from "@/utils/currency";
import { BookmarkButton } from "./bookmark-button";

type BountyCardProps = {
  bounty: AvailableBounty | SearchableBounty;
  isBookmarked?: boolean;
  showBookmarkButton?: boolean;
};

export function BountyCard({
  bounty,
  isBookmarked = false,
  showBookmarkButton = true,
}: BountyCardProps) {
  const deadlineDate = new Date(bounty.deadline);
  const isOverdue = deadlineDate < new Date();
  const daysLeft = Math.ceil(
    (deadlineDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  );

  // Check if organization has rating (SearchableBounty type)
  const orgRating = "avgRating" in bounty.organization ? bounty.organization.avgRating : null;

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg truncate">{bounty.title}</CardTitle>
            <CardDescription className="flex items-center gap-1 mt-1">
              <Building2 className="h-3 w-3" />
              <span>{bounty.organization.name}</span>
              {orgRating !== null && (
                <>
                  <span className="text-muted-foreground/50">·</span>
                  <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                  <span>{orgRating.toFixed(1)}</span>
                </>
              )}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {showBookmarkButton && (
              <BookmarkButton
                ticketId={bounty.id}
                isBookmarked={isBookmarked}
                variant="icon"
              />
            )}
            <Badge variant={bounty.hasUserClaim ? "secondary" : "default"}>
              {bounty.hasUserClaim ? "Claimed" : "Available"}
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1">
        <p className="text-sm text-muted-foreground line-clamp-3 mb-4">
          {bounty.content}
        </p>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-green-600" />
            <span className="font-semibold text-green-600">
              {fromCent(bounty.bounty)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Clock
              className={`h-4 w-4 ${isOverdue ? "text-red-500" : "text-muted-foreground"}`}
            />
            <span className={isOverdue ? "text-red-500" : ""}>
              {isOverdue
                ? "Overdue"
                : daysLeft === 0
                  ? "Due today"
                  : `${daysLeft} day${daysLeft !== 1 ? "s" : ""} left`}
            </span>
          </div>

          <div className="flex items-center gap-2 col-span-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span>
              {bounty.activeClaimsCount} active claim
              {bounty.activeClaimsCount !== 1 ? "s" : ""}
            </span>
          </div>
        </div>
      </CardContent>

      <CardFooter>
        <Button asChild className="w-full" variant={bounty.hasUserClaim ? "outline" : "default"}>
          <Link href={hunterBountyPath(bounty.id)}>
            {bounty.hasUserClaim ? "View Claim" : "View Details"}
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
