import {
  ArrowRight,
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  Target,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { Heading } from "@/components/heading";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BountyTrendsChart,
  BountyValueTrendsChart,
} from "@/features/bounty-claim/components/charts";
import {
  getOrganizationBountyStats,
  getOrganizationBountyTrends,
  getOrganizationRecentActivity,
  getOrganizationTopHunters,
} from "@/features/bounty-claim/queries";
import { ticketPath } from "@/paths";
import { fromCent } from "@/utils/currency";

type BountyAnalyticsPageProps = {
  params: Promise<{ organizationId: string }>;
};

// Types derived from query return types
type TopHunter = Awaited<ReturnType<typeof getOrganizationTopHunters>>[number];
type RecentActivity = Awaited<ReturnType<typeof getOrganizationRecentActivity>>[number];

const claimStatusConfig: Record<
  string,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  PENDING: { label: "Pending", variant: "secondary" },
  ACTIVE: { label: "In Progress", variant: "outline" },
  SUBMITTED: { label: "Submitted", variant: "default" },
  APPROVED: { label: "Approved", variant: "default" },
  REJECTED: { label: "Rejected", variant: "destructive" },
  CANCELLED: { label: "Cancelled", variant: "secondary" },
  EXPIRED: { label: "Expired", variant: "secondary" },
};

export default async function BountyAnalyticsPage({
  params,
}: BountyAnalyticsPageProps) {
  const { organizationId } = await params;

  const [stats, topHunters, recentActivity, trends] = await Promise.all([
    getOrganizationBountyStats(organizationId),
    getOrganizationTopHunters(organizationId, 5),
    getOrganizationRecentActivity(organizationId, 8),
    getOrganizationBountyTrends(organizationId),
  ]);

  return (
    <div className="flex-1 flex flex-col gap-y-8">
      <Heading
        title="Bounty Analytics"
        description="Track your organization's bounty marketplace performance"
      />

      {/* Primary Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Bounties</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.tickets.total}</div>
            <div className="flex gap-2 mt-1 flex-wrap">
              <Badge variant="secondary" className="text-xs">
                {stats.tickets.open.count} open
              </Badge>
              <Badge variant="outline" className="text-xs">
                {stats.tickets.inProgress.count} in progress
              </Badge>
              <Badge variant="default" className="text-xs">
                {stats.tickets.done.count} done
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Bounty Value
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {fromCent(stats.tickets.totalBountyValue)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {fromCent(stats.tickets.open.totalBounty)} open ·{" "}
              {fromCent(stats.tickets.done.totalBounty)} completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Claims</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.claims.totalActive}</div>
            <div className="flex gap-2 mt-1 flex-wrap">
              {stats.claims.submitted > 0 && (
                <Badge variant="default" className="text-xs">
                  {stats.claims.submitted} awaiting review
                </Badge>
              )}
              {stats.claims.active > 0 && (
                <Badge variant="outline" className="text-xs">
                  {stats.claims.active} working
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Paid Out</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {fromCent(stats.payouts.totalPaid)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.payouts.payoutCount} payouts processed
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Secondary Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Approval Rate</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.claims.approvalRate !== null
                ? `${stats.claims.approvalRate}%`
                : "—"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.claims.approved} approved / {stats.claims.rejected} rejected
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Payouts</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">
              {fromCent(stats.payouts.totalPending)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              awaiting processing
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Failed Payouts</CardTitle>
            <XCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {fromCent(stats.payouts.totalFailed)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              needs attention
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Bounty Trends Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        <BountyTrendsChart
          data={trends}
          title="Bounty Count Trends"
          description="Bounties created vs completed over the last 6 months"
        />
        <BountyValueTrendsChart
          data={trends}
          title="Bounty Value Trends"
          description="Value of bounties created vs completed"
        />
      </div>

      {/* Top Hunters and Recent Activity */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Top Hunters
            </CardTitle>
          </CardHeader>
          <CardContent>
            {topHunters.length === 0 ? (
              <p className="text-muted-foreground text-sm py-4">
                No hunters have completed bounties yet.
              </p>
            ) : (
              <div className="space-y-4">
                {topHunters.map((hunter: TopHunter, index: number) => (
                  <div
                    key={hunter.hunterProfileId}
                    className="flex items-center gap-3"
                  >
                    <span className="text-lg font-bold text-muted-foreground w-6">
                      #{index + 1}
                    </span>
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={hunter.avatarUrl || undefined} />
                      <AvatarFallback>
                        {hunter.displayName.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{hunter.displayName}</p>
                      <p className="text-sm text-muted-foreground">
                        {hunter.bountiesCompleted} bounties completed
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-green-600">
                        {fromCent(hunter.totalEarnedInOrg)}
                      </p>
                      {hunter.avgRating && (
                        <p className="text-xs text-muted-foreground">
                          ★ {hunter.avgRating.toFixed(1)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentActivity.length === 0 ? (
              <p className="text-muted-foreground text-sm py-4">
                No recent bounty activity.
              </p>
            ) : (
              <div className="space-y-3">
                {recentActivity.map((activity: RecentActivity) => {
                  const statusConfig = claimStatusConfig[activity.type] || {
                    label: activity.type,
                    variant: "secondary" as const,
                  };

                  return (
                    <div
                      key={activity.id}
                      className="flex items-start gap-3 py-2 border-b last:border-b-0"
                    >
                      <Avatar className="h-8 w-8 mt-0.5">
                        <AvatarImage src={activity.hunterAvatar || undefined} />
                        <AvatarFallback className="text-xs">
                          {activity.hunterName.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm truncate">
                            {activity.hunterName}
                          </span>
                          <Badge
                            variant={statusConfig.variant}
                            className="text-xs"
                          >
                            {statusConfig.label}
                          </Badge>
                        </div>
                        <Link
                          href={ticketPath(activity.ticketId)}
                          className="text-sm text-muted-foreground hover:underline truncate block"
                        >
                          {activity.ticketTitle}
                        </Link>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted-foreground">
                            {formatRelativeTime(activity.timestamp)}
                          </span>
                          <span className="text-xs font-medium text-green-600">
                            {fromCent(activity.bountyAmount)}
                          </span>
                        </div>
                      </div>
                      <Link href={ticketPath(activity.ticketId)}>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}
