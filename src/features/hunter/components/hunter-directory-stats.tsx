"use client";

import { CheckCircle2, Star, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

type HunterDirectoryStatsProps = {
  totalHunters: number;
  availableHunters: number;
  avgRating: number | null;
};

export function HunterDirectoryStats({
  totalHunters,
  availableHunters,
  avgRating,
}: HunterDirectoryStatsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold">{totalHunters}</p>
              <p className="text-xs text-muted-foreground">Total Hunters</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{availableHunters}</p>
              <p className="text-xs text-muted-foreground">Available Now</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-500/10">
              <Star className="h-5 w-5 text-yellow-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {avgRating !== null ? avgRating.toFixed(1) : "N/A"}
              </p>
              <p className="text-xs text-muted-foreground">Average Rating</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
