"use client";

import { Award, CheckCircle2, Star } from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { publicHunterProfilePath } from "@/paths";
import { SearchableHunter } from "../queries/search-hunters";

type HunterCardProps = {
  hunter: SearchableHunter;
};

export function HunterCard({ hunter }: HunterCardProps) {
  const initials = hunter.displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-start gap-4">
          <Avatar className="h-12 w-12">
            <AvatarImage src={hunter.avatarUrl || undefined} alt={hunter.displayName} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <CardTitle className="text-base truncate">{hunter.displayName}</CardTitle>
              {hunter.isAvailable && (
                <Badge variant="outline" className="shrink-0 border-green-500 text-green-600">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Available
                </Badge>
              )}
            </div>
            {hunter.headline && (
              <CardDescription className="truncate mt-1">
                {hunter.headline}
              </CardDescription>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        {/* Stats Row */}
        <div className="flex items-center gap-4 text-sm">
          {hunter.avgRating !== null && (
            <div className="flex items-center gap-1">
              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
              <span className="font-medium">{hunter.avgRating.toFixed(1)}</span>
              <span className="text-muted-foreground">({hunter.totalReviews})</span>
            </div>
          )}
          <div className="flex items-center gap-1 text-muted-foreground">
            <Award className="h-4 w-4" />
            <span>{hunter.totalBounties} completed</span>
          </div>
        </div>

        {/* Skills */}
        {hunter.skills.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {hunter.skills.slice(0, 4).map((skill) => (
              <Badge key={skill} variant="secondary" className="text-xs">
                {skill}
              </Badge>
            ))}
            {hunter.skills.length > 4 && (
              <Badge variant="secondary" className="text-xs">
                +{hunter.skills.length - 4}
              </Badge>
            )}
          </div>
        )}

        {/* Bio Preview */}
        {hunter.bio && (
          <p className="text-sm text-muted-foreground line-clamp-2">{hunter.bio}</p>
        )}
      </CardContent>

      <CardFooter>
        <Button asChild className="w-full" variant="outline">
          <Link href={publicHunterProfilePath(hunter.id)}>View Profile</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
