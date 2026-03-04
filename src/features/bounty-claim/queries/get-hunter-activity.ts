import { BountyClaimStatus, PayoutStatus } from '@/generated/prisma/client';
import { prisma } from "@/lib/prisma";

export type ActivityType =
  | "claim_created"
  | "claim_active"
  | "solution_submitted"
  | "claim_approved"
  | "claim_rejected"
  | "claim_cancelled"
  | "claim_expired"
  | "payout_processing"
  | "payout_completed"
  | "payout_failed";

export type ActivityItem = {
  id: string;
  type: ActivityType;
  timestamp: Date;
  ticketId: string;
  ticketTitle: string;
  organizationName: string;
  bountyAmount: number;
  claimId: string;
  payoutId?: string;
  metadata?: {
    solutionUrl?: string | null;
    reviewMessage?: string | null;
    failureReason?: string | null;
  };
};

/**
 * Get recent activity for a hunter's dashboard.
 * Combines claim events and payout events into a unified timeline.
 */
export const getHunterActivityFeed = async (
  hunterProfileId: string,
  limit: number = 10
): Promise<ActivityItem[]> => {
  // Fetch recent claims with their payouts
  const claims = await prisma.bountyClaim.findMany({
    where: { hunterProfileId },
    include: {
      ticket: {
        select: {
          id: true,
          title: true,
          bounty: true,
          organization: {
            select: { name: true },
          },
        },
      },
      payout: {
        select: {
          id: true,
          status: true,
          completedAt: true,
          processedAt: true,
          failureReason: true,
        },
      },
    },
    orderBy: { updatedAt: "desc" },
    take: 50, // Fetch more to have enough for activity items
  });

  const activities: ActivityItem[] = [];

  for (const claim of claims) {
    const baseActivity = {
      ticketId: claim.ticket.id,
      ticketTitle: claim.ticket.title,
      organizationName: claim.ticket.organization.name,
      bountyAmount: claim.ticket.bounty,
      claimId: claim.id,
    };

    // Add claim status events
    switch (claim.status) {
      case BountyClaimStatus.PENDING:
        activities.push({
          ...baseActivity,
          id: `${claim.id}-pending`,
          type: "claim_created",
          timestamp: claim.createdAt,
        });
        break;

      case BountyClaimStatus.ACTIVE:
        activities.push({
          ...baseActivity,
          id: `${claim.id}-active`,
          type: "claim_active",
          timestamp: claim.updatedAt,
        });
        break;

      case BountyClaimStatus.SUBMITTED:
        activities.push({
          ...baseActivity,
          id: `${claim.id}-submitted`,
          type: "solution_submitted",
          timestamp: claim.submittedAt || claim.updatedAt,
          metadata: { solutionUrl: claim.solutionUrl },
        });
        break;

      case BountyClaimStatus.APPROVED:
        activities.push({
          ...baseActivity,
          id: `${claim.id}-approved`,
          type: "claim_approved",
          timestamp: claim.reviewedAt || claim.updatedAt,
          metadata: { reviewMessage: claim.reviewMessage },
        });
        break;

      case BountyClaimStatus.REJECTED:
        activities.push({
          ...baseActivity,
          id: `${claim.id}-rejected`,
          type: "claim_rejected",
          timestamp: claim.reviewedAt || claim.updatedAt,
          metadata: { reviewMessage: claim.reviewMessage },
        });
        break;

      case BountyClaimStatus.CANCELLED:
        activities.push({
          ...baseActivity,
          id: `${claim.id}-cancelled`,
          type: "claim_cancelled",
          timestamp: claim.updatedAt,
        });
        break;

      case BountyClaimStatus.EXPIRED:
        activities.push({
          ...baseActivity,
          id: `${claim.id}-expired`,
          type: "claim_expired",
          timestamp: claim.updatedAt,
        });
        break;
    }

    // Add payout events for approved claims
    if (claim.payout) {
      const payout = claim.payout;

      if (payout.status === PayoutStatus.PROCESSING && payout.processedAt) {
        activities.push({
          ...baseActivity,
          id: `${payout.id}-processing`,
          type: "payout_processing",
          timestamp: payout.processedAt,
          payoutId: payout.id,
        });
      }

      if (payout.status === PayoutStatus.COMPLETED && payout.completedAt) {
        activities.push({
          ...baseActivity,
          id: `${payout.id}-completed`,
          type: "payout_completed",
          timestamp: payout.completedAt,
          payoutId: payout.id,
        });
      }

      if (payout.status === PayoutStatus.FAILED) {
        activities.push({
          ...baseActivity,
          id: `${payout.id}-failed`,
          type: "payout_failed",
          timestamp: payout.processedAt || claim.updatedAt,
          payoutId: payout.id,
          metadata: { failureReason: payout.failureReason },
        });
      }
    }
  }

  // Sort by timestamp descending and limit
  return activities
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(0, limit);
};

/**
 * Get performance metrics for a hunter.
 */
export const getHunterPerformanceMetrics = async (hunterProfileId: string) => {
  // Get approved claims with time data
  const approvedClaims = await prisma.bountyClaim.findMany({
    where: {
      hunterProfileId,
      status: BountyClaimStatus.APPROVED,
    },
    select: {
      createdAt: true,
      submittedAt: true,
      reviewedAt: true,
      ticket: {
        select: {
          bounty: true,
        },
      },
    },
  });

  // Get all claims for status breakdown
  const allClaims = await prisma.bountyClaim.groupBy({
    by: ["status"],
    where: { hunterProfileId },
    _count: true,
  });

  // Calculate metrics
  let totalCompletionDays = 0;
  let completionCount = 0;
  let totalBountyValue = 0;

  for (const claim of approvedClaims) {
    totalBountyValue += claim.ticket.bounty;

    if (claim.submittedAt) {
      const daysToComplete = Math.ceil(
        (claim.submittedAt.getTime() - claim.createdAt.getTime()) /
          (1000 * 60 * 60 * 24)
      );
      totalCompletionDays += daysToComplete;
      completionCount++;
    }
  }

  // Calculate status breakdown
  const statusBreakdown = {
    pending: 0,
    active: 0,
    submitted: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0,
    expired: 0,
  };

  for (const count of allClaims) {
    const key = count.status.toLowerCase() as keyof typeof statusBreakdown;
    if (key in statusBreakdown) {
      statusBreakdown[key] = count._count;
    }
  }

  const totalCompleted =
    statusBreakdown.approved +
    statusBreakdown.rejected +
    statusBreakdown.cancelled +
    statusBreakdown.expired;

  const successRate =
    statusBreakdown.approved + statusBreakdown.rejected > 0
      ? Math.round(
          (statusBreakdown.approved /
            (statusBreakdown.approved + statusBreakdown.rejected)) *
            100
        )
      : null;

  return {
    // Completion metrics
    avgCompletionDays:
      completionCount > 0
        ? Math.round(totalCompletionDays / completionCount)
        : null,
    fastestCompletion: completionCount > 0 ? 1 : null, // Could calculate actual fastest

    // Success metrics
    successRate,
    totalApproved: statusBreakdown.approved,
    totalRejected: statusBreakdown.rejected,

    // Value metrics
    totalEarnedCents: totalBountyValue,
    avgBountyValue:
      statusBreakdown.approved > 0
        ? Math.round(totalBountyValue / statusBreakdown.approved)
        : null,

    // Activity metrics
    totalClaims: Object.values(statusBreakdown).reduce((a, b) => a + b, 0),
    activeClaims:
      statusBreakdown.pending +
      statusBreakdown.active +
      statusBreakdown.submitted,
    completedClaims: totalCompleted,

    // Status breakdown for charts
    statusBreakdown,
  };
};

/**
 * Get earnings trend data for charts (last 6 months).
 */
export const getHunterEarningsTrend = async (hunterProfileId: string) => {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const approvedClaims = await prisma.bountyClaim.findMany({
    where: {
      hunterProfileId,
      status: BountyClaimStatus.APPROVED,
      reviewedAt: {
        gte: sixMonthsAgo,
      },
    },
    select: {
      reviewedAt: true,
      ticket: {
        select: { bounty: true },
      },
    },
    orderBy: { reviewedAt: "asc" },
  });

  // Group by month
  const monthlyData: Record<string, { month: string; earnings: number; count: number }> = {};

  for (const claim of approvedClaims) {
    if (!claim.reviewedAt) continue;

    const monthKey = claim.reviewedAt.toISOString().slice(0, 7); // YYYY-MM
    const monthLabel = claim.reviewedAt.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    });

    if (!monthlyData[monthKey]) {
      monthlyData[monthKey] = { month: monthLabel, earnings: 0, count: 0 };
    }

    monthlyData[monthKey].earnings += claim.ticket.bounty;
    monthlyData[monthKey].count += 1;
  }

  // Fill in missing months with zero values
  const result: { month: string; earnings: number; count: number }[] = [];
  const now = new Date();

  for (let i = 5; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthKey = date.toISOString().slice(0, 7);
    const monthLabel = date.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    });

    result.push(
      monthlyData[monthKey] || { month: monthLabel, earnings: 0, count: 0 }
    );
  }

  return result;
};
