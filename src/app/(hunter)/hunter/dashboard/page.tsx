import {
  ArrowRight,
  Clock,
  DollarSign,
  Target,
  TrendingUp,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import { Heading } from "@/components/heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { ActivityFeed } from "@/features/bounty-claim/components/activity-feed";
import { EarningsChart } from "@/features/bounty-claim/components/charts";
import {
  getHunterActiveClaims,
  getHunterActivityFeed,
  getHunterClaimStats,
  getHunterEarningsTrend,
  getHunterPerformanceMetrics,
} from "@/features/bounty-claim/queries";
import { getHunterProfile } from "@/features/hunter/queries/get-hunter-profile";
import { hunterActivePath, hunterMarketplacePath } from "@/paths";
import { fromCent } from "@/utils/currency";

type ActiveClaim = Awaited<ReturnType<typeof getHunterActiveClaims>>[number];

function calculateDaysLeft(deadline: Date, now: Date): number {
  return Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export default async function HunterDashboardPage() {
  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  const hunterProfile = await getHunterProfile(user.id);

  if (!hunterProfile) {
    return null; // Layout handles redirect
  }

  // Fetch all dashboard data in parallel
  const [activeClaims, claimStats, performanceMetrics, activityFeed, earningsTrend] =
    await Promise.all([
      getHunterActiveClaims(hunterProfile.id),
      getHunterClaimStats(hunterProfile.id),
      getHunterPerformanceMetrics(hunterProfile.id),
      getHunterActivityFeed(hunterProfile.id, 5),
      getHunterEarningsTrend(hunterProfile.id),
    ]);

  // Capture current time once outside render
  const now = new Date();

  return (
    <div className="flex-1 flex flex-col gap-y-8">
      <Heading
        title={`Welcome back, ${hunterProfile.displayName}`}
        description="Your bounty hunter dashboard"
      />

      {/* Primary Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <h3 className="text-sm font-medium">Total Earned</h3>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {fromCent(hunterProfile.totalEarnedCents)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              from {hunterProfile.totalBounties} bounties
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <h3 className="text-sm font-medium">Active Claims</h3>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{claimStats.totalActive}</div>
            <div className="flex gap-2 mt-1">
              {claimStats.pending > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {claimStats.pending} pending
                </Badge>
              )}
              {claimStats.active > 0 && (
                <Badge variant="outline" className="text-xs">
                  {claimStats.active} in progress
                </Badge>
              )}
              {claimStats.submitted > 0 && (
                <Badge variant="default" className="text-xs">
                  {claimStats.submitted} submitted
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <h3 className="text-sm font-medium">Success Rate</h3>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {performanceMetrics.successRate !== null
                ? `${performanceMetrics.successRate}%`
                : "—"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {performanceMetrics.totalApproved} approved /{" "}
              {performanceMetrics.totalApproved + performanceMetrics.totalRejected}{" "}
              reviewed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <h3 className="text-sm font-medium">Avg Completion</h3>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {performanceMetrics.avgCompletionDays !== null
                ? `${performanceMetrics.avgCompletionDays} days`
                : "—"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              average time to complete
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Secondary Stats Row */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <h3 className="text-sm font-medium">Average Rating</h3>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {hunterProfile.avgRating
                ? `${hunterProfile.avgRating.toFixed(1)} / 5`
                : "No ratings yet"}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <h3 className="text-sm font-medium">Avg Bounty Value</h3>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {performanceMetrics.avgBountyValue
                ? fromCent(performanceMetrics.avgBountyValue)
                : "—"}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <h3 className="text-sm font-medium">Status</h3>
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${hunterProfile.isAvailable ? "text-green-600" : "text-amber-600"}`}
            >
              {hunterProfile.isAvailable ? "Available" : "Busy"}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Earnings Trend Chart */}
      <EarningsChart data={earningsTrend} title="Earnings Over Time" />

      {/* Active Bounties and Recent Activity */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <h3 className="text-lg font-medium">Active Bounties</h3>
            {activeClaims.length > 0 && (
              <Link href={hunterActivePath()}>
                <Button variant="ghost" size="sm">
                  View All
                  <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </Link>
            )}
          </CardHeader>
          <CardContent>
            {activeClaims.length === 0 ? (
              <div className="text-center py-6">
                <Target className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
                <p className="text-muted-foreground mb-4">No active bounties</p>
                <Link href={hunterMarketplacePath()}>
                  <Button>Browse Marketplace</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {activeClaims.slice(0, 3).map((claim: ActiveClaim) => {
                  const deadline = new Date(claim.ticket.deadline);
                  const daysLeft = calculateDaysLeft(deadline, now);

                  return (
                    <div
                      key={claim.id}
                      className="flex items-center justify-between p-3 rounded-lg border"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">
                          {claim.ticket.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge
                            variant={
                              claim.status === "SUBMITTED"
                                ? "default"
                                : claim.status === "ACTIVE"
                                  ? "outline"
                                  : "secondary"
                            }
                            className="text-xs"
                          >
                            {claim.status}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {claim.ticket.organization.name}
                          </span>
                        </div>
                      </div>
                      <div className="text-right ml-4">
                        <p className="font-bold text-green-600">
                          {fromCent(claim.ticket.bounty)}
                        </p>
                        <p
                          className={`text-xs ${daysLeft <= 3 ? "text-red-500" : "text-muted-foreground"}`}
                        >
                          {daysLeft > 0 ? `${daysLeft}d left` : "Overdue"}
                        </p>
                      </div>
                    </div>
                  );
                })}
                {activeClaims.length > 3 && (
                  <p className="text-sm text-muted-foreground text-center pt-2">
                    +{activeClaims.length - 3} more active bounties
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-lg font-medium">Recent Activity</h3>
          </CardHeader>
          <CardContent>
            <ActivityFeed activities={activityFeed} showViewAll />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
