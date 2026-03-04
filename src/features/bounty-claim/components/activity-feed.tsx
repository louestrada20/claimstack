import {
  AlertCircle,
  ArrowRight,
  Banknote,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  Send,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  ActivityItem,
  ActivityType,
} from "@/features/bounty-claim/queries/get-hunter-activity";
import { hunterBountyPath } from "@/paths";
import { fromCent } from "@/utils/currency";

type ActivityFeedProps = {
  activities: ActivityItem[];
  showViewAll?: boolean;
};

const activityConfig: Record<
  ActivityType,
  {
    label: string;
    icon: typeof CheckCircle2;
    iconColor: string;
    description: (item: ActivityItem) => string;
  }
> = {
  claim_created: {
    label: "Claim Created",
    icon: FileText,
    iconColor: "text-blue-500",
    description: (item) => `You claimed the bounty "${item.ticketTitle}"`,
  },
  claim_active: {
    label: "Started Working",
    icon: ArrowRight,
    iconColor: "text-indigo-500",
    description: (item) => `You started working on "${item.ticketTitle}"`,
  },
  solution_submitted: {
    label: "Solution Submitted",
    icon: Send,
    iconColor: "text-purple-500",
    description: (item) => `You submitted your solution for "${item.ticketTitle}"`,
  },
  claim_approved: {
    label: "Bounty Approved",
    icon: CheckCircle2,
    iconColor: "text-green-500",
    description: (item) =>
      `Your solution was approved! Earned ${fromCent(item.bountyAmount)}`,
  },
  claim_rejected: {
    label: "Claim Rejected",
    icon: XCircle,
    iconColor: "text-red-500",
    description: (item) => `Your solution for "${item.ticketTitle}" was rejected`,
  },
  claim_cancelled: {
    label: "Claim Cancelled",
    icon: XCircle,
    iconColor: "text-gray-500",
    description: (item) => `You cancelled your claim on "${item.ticketTitle}"`,
  },
  claim_expired: {
    label: "Claim Expired",
    icon: Clock,
    iconColor: "text-amber-500",
    description: (item) => `Your claim on "${item.ticketTitle}" expired`,
  },
  payout_processing: {
    label: "Payout Processing",
    icon: Loader2,
    iconColor: "text-blue-500",
    description: (item) =>
      `Payout of ${fromCent(item.bountyAmount)} is being processed`,
  },
  payout_completed: {
    label: "Payout Received",
    icon: Banknote,
    iconColor: "text-green-500",
    description: (item) =>
      `You received ${fromCent(item.bountyAmount)} for "${item.ticketTitle}"`,
  },
  payout_failed: {
    label: "Payout Failed",
    icon: AlertCircle,
    iconColor: "text-red-500",
    description: (item) =>
      `Payout for "${item.ticketTitle}" failed. Please check your payment settings.`,
  },
};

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

function ActivityItemComponent({ item }: { item: ActivityItem }) {
  const config = activityConfig[item.type];
  const Icon = config.icon;

  return (
    <div className="flex gap-3 py-3 border-b last:border-b-0">
      <div
        className={`flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center ${config.iconColor}`}
      >
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-medium">{config.label}</span>
          <Badge variant="outline" className="text-xs">
            {item.organizationName}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground truncate">
          {config.description(item)}
        </p>
        {item.metadata?.reviewMessage && (
          <p className="text-xs text-muted-foreground mt-1 italic">
            &quot;{item.metadata.reviewMessage}&quot;
          </p>
        )}
        {item.metadata?.failureReason && (
          <p className="text-xs text-red-500 mt-1">
            {item.metadata.failureReason}
          </p>
        )}
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xs text-muted-foreground">
            {formatRelativeTime(item.timestamp)}
          </span>
          <Link
            href={hunterBountyPath(item.ticketId)}
            className="text-xs text-primary hover:underline"
          >
            View Bounty
          </Link>
        </div>
      </div>
      <div className="flex-shrink-0 text-right">
        <span className="text-sm font-medium text-green-600">
          {fromCent(item.bountyAmount)}
        </span>
      </div>
    </div>
  );
}

export function ActivityFeed({ activities, showViewAll }: ActivityFeedProps) {
  if (activities.length === 0) {
    return (
      <div className="text-center py-8">
        <FileText className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
        <p className="text-muted-foreground">No recent activity</p>
        <p className="text-sm text-muted-foreground mt-1">
          Start claiming bounties to see your activity here
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="divide-y">
        {activities.map((activity) => (
          <ActivityItemComponent key={activity.id} item={activity} />
        ))}
      </div>
      {showViewAll && activities.length >= 5 && (
        <div className="pt-4 text-center">
          <Link
            href="/hunter/active"
            className="text-sm text-primary hover:underline"
          >
            View all activity →
          </Link>
        </div>
      )}
    </div>
  );
}

/**
 * Compact version for dashboard sidebar
 */
export function ActivityFeedCompact({
  activities,
}: {
  activities: ActivityItem[];
}) {
  if (activities.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-2">No recent activity</p>
    );
  }

  return (
    <div className="space-y-2">
      {activities.slice(0, 5).map((activity) => {
        const config = activityConfig[activity.type];
        const Icon = config.icon;

        return (
          <div key={activity.id} className="flex items-center gap-2 text-sm">
            <Icon className={`h-3 w-3 flex-shrink-0 ${config.iconColor}`} />
            <span className="truncate flex-1">{config.label}</span>
            <span className="text-xs text-muted-foreground flex-shrink-0">
              {formatRelativeTime(activity.timestamp)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
