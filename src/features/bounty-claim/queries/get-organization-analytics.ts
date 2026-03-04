import { BountyClaimStatus, PayoutStatus, TicketStatus } from '@/generated/prisma/client';
import { prisma } from "@/lib/prisma";

/**
 * Get bounty statistics for an organization.
 */
export const getOrganizationBountyStats = async (organizationId: string) => {
  // Get ticket stats
  const tickets = await prisma.ticket.groupBy({
    by: ["status"],
    where: { organizationId },
    _count: true,
    _sum: { bounty: true },
  });

  const ticketStats = {
    open: { count: 0, totalBounty: 0 },
    inProgress: { count: 0, totalBounty: 0 },
    done: { count: 0, totalBounty: 0 },
  };

  for (const ticket of tickets) {
    if (ticket.status === TicketStatus.OPEN) {
      ticketStats.open.count = ticket._count;
      ticketStats.open.totalBounty = ticket._sum.bounty || 0;
    } else if (ticket.status === TicketStatus.IN_PROGRESS) {
      ticketStats.inProgress.count = ticket._count;
      ticketStats.inProgress.totalBounty = ticket._sum.bounty || 0;
    } else if (ticket.status === TicketStatus.DONE) {
      ticketStats.done.count = ticket._count;
      ticketStats.done.totalBounty = ticket._sum.bounty || 0;
    }
  }

  // Get claim stats
  const claims = await prisma.bountyClaim.groupBy({
    by: ["status"],
    where: {
      ticket: { organizationId },
    },
    _count: true,
  });

  const claimStats = {
    pending: 0,
    active: 0,
    submitted: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0,
    expired: 0,
  };

  for (const claim of claims) {
    const key = claim.status.toLowerCase() as keyof typeof claimStats;
    if (key in claimStats) {
      claimStats[key] = claim._count;
    }
  }

  // Get payout stats
  const payouts = await prisma.bountyPayout.findMany({
    where: {
      claim: {
        ticket: { organizationId },
      },
    },
    select: {
      amountCents: true,
      status: true,
    },
  });

  const payoutStats = {
    totalPaid: 0,
    totalPending: 0,
    totalFailed: 0,
    payoutCount: payouts.length,
  };

  for (const payout of payouts) {
    if (payout.status === PayoutStatus.COMPLETED) {
      payoutStats.totalPaid += payout.amountCents;
    } else if (
      payout.status === PayoutStatus.PENDING ||
      payout.status === PayoutStatus.PROCESSING ||
      payout.status === PayoutStatus.AWAITING_SETUP
    ) {
      payoutStats.totalPending += payout.amountCents;
    } else if (payout.status === PayoutStatus.FAILED) {
      payoutStats.totalFailed += payout.amountCents;
    }
  }

  return {
    tickets: {
      total:
        ticketStats.open.count +
        ticketStats.inProgress.count +
        ticketStats.done.count,
      ...ticketStats,
      totalBountyValue:
        ticketStats.open.totalBounty +
        ticketStats.inProgress.totalBounty +
        ticketStats.done.totalBounty,
    },
    claims: {
      ...claimStats,
      totalActive: claimStats.pending + claimStats.active + claimStats.submitted,
      totalCompleted:
        claimStats.approved +
        claimStats.rejected +
        claimStats.cancelled +
        claimStats.expired,
      approvalRate:
        claimStats.approved + claimStats.rejected > 0
          ? Math.round(
              (claimStats.approved / (claimStats.approved + claimStats.rejected)) *
                100
            )
          : null,
    },
    payouts: payoutStats,
  };
};

/**
 * Get top hunters for an organization.
 */
export const getOrganizationTopHunters = async (
  organizationId: string,
  limit: number = 5
) => {
  const topHunters = await prisma.bountyClaim.groupBy({
    by: ["hunterProfileId"],
    where: {
      ticket: { organizationId },
      status: BountyClaimStatus.APPROVED,
    },
    _count: true,
    orderBy: {
      _count: {
        hunterProfileId: "desc",
      },
    },
    take: limit,
  });

  // Get hunter profile details
  const hunterIds = topHunters.map((h) => h.hunterProfileId);
  const hunterProfiles = await prisma.hunterProfile.findMany({
    where: { id: { in: hunterIds } },
    select: {
      id: true,
      displayName: true,
      avatarUrl: true,
      totalEarnedCents: true,
      avgRating: true,
    },
  });

  // Calculate org-specific earnings for each hunter
  const orgEarnings: Record<string, number> = {};
  for (const hunter of topHunters) {
    const claims = await prisma.bountyClaim.findMany({
      where: {
        hunterProfileId: hunter.hunterProfileId,
        ticket: { organizationId },
        status: BountyClaimStatus.APPROVED,
      },
      include: {
        ticket: { select: { bounty: true } },
      },
    });
    orgEarnings[hunter.hunterProfileId] = claims.reduce(
      (sum, c) => sum + c.ticket.bounty,
      0
    );
  }

  const profileMap = new Map(hunterProfiles.map((p) => [p.id, p]));

  return topHunters.map((h) => {
    const profile = profileMap.get(h.hunterProfileId);
    return {
      hunterProfileId: h.hunterProfileId,
      displayName: profile?.displayName || "Unknown",
      avatarUrl: profile?.avatarUrl,
      avgRating: profile?.avgRating,
      bountiesCompleted: h._count,
      totalEarnedInOrg: orgEarnings[h.hunterProfileId] || 0,
    };
  });
};

/**
 * Get recent bounty activity for an organization.
 */
export const getOrganizationRecentActivity = async (
  organizationId: string,
  limit: number = 10
) => {
  const recentClaims = await prisma.bountyClaim.findMany({
    where: {
      ticket: { organizationId },
    },
    include: {
      ticket: {
        select: {
          id: true,
          title: true,
          bounty: true,
        },
      },
      hunterProfile: {
        select: {
          displayName: true,
          avatarUrl: true,
        },
      },
    },
    orderBy: { updatedAt: "desc" },
    take: limit,
  });

  return recentClaims.map((claim) => ({
    id: claim.id,
    type: claim.status,
    timestamp: claim.updatedAt,
    ticketId: claim.ticket.id,
    ticketTitle: claim.ticket.title,
    bountyAmount: claim.ticket.bounty,
    hunterName: claim.hunterProfile.displayName,
    hunterAvatar: claim.hunterProfile.avatarUrl,
  }));
};

/**
 * Get bounty trends over time for an organization.
 */
export const getOrganizationBountyTrends = async (organizationId: string) => {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  // Get completed bounties by month
  const completedBounties = await prisma.bountyClaim.findMany({
    where: {
      ticket: { organizationId },
      status: BountyClaimStatus.APPROVED,
      reviewedAt: { gte: sixMonthsAgo },
    },
    include: {
      ticket: { select: { bounty: true } },
    },
    orderBy: { reviewedAt: "asc" },
  });

  // Get created bounties by month
  const createdTickets = await prisma.ticket.findMany({
    where: {
      organizationId,
      createdAt: { gte: sixMonthsAgo },
    },
    select: {
      createdAt: true,
      bounty: true,
    },
    orderBy: { createdAt: "asc" },
  });

  // Group by month
  const monthlyData: Record<
    string,
    {
      month: string;
      created: number;
      createdValue: number;
      completed: number;
      completedValue: number;
    }
  > = {};

  // Initialize with past 6 months
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthKey = date.toISOString().slice(0, 7);
    const monthLabel = date.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    });
    monthlyData[monthKey] = {
      month: monthLabel,
      created: 0,
      createdValue: 0,
      completed: 0,
      completedValue: 0,
    };
  }

  // Populate created
  for (const ticket of createdTickets) {
    const monthKey = ticket.createdAt.toISOString().slice(0, 7);
    if (monthlyData[monthKey]) {
      monthlyData[monthKey].created += 1;
      monthlyData[monthKey].createdValue += ticket.bounty;
    }
  }

  // Populate completed
  for (const claim of completedBounties) {
    if (!claim.reviewedAt) continue;
    const monthKey = claim.reviewedAt.toISOString().slice(0, 7);
    if (monthlyData[monthKey]) {
      monthlyData[monthKey].completed += 1;
      monthlyData[monthKey].completedValue += claim.ticket.bounty;
    }
  }

  return Object.values(monthlyData);
};
