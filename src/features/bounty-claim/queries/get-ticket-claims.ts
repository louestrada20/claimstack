import { BountyClaimStatus } from '@/generated/prisma/client';
import { prisma } from "@/lib/prisma";

/**
 * Get all claims for a specific ticket (for organization view).
 */
export const getTicketClaims = async (ticketId: string) => {
  return prisma.bountyClaim.findMany({
    where: { ticketId },
    include: {
      hunterProfile: {
        select: {
          id: true,
          displayName: true,
          avatarUrl: true,
          bio: true,
          totalBounties: true,
          avgRating: true,
          user: {
            select: {
              username: true,
              email: true,
            },
          },
        },
      },
    },
    orderBy: [
      { status: "asc" }, // Show SUBMITTED first
      { createdAt: "desc" },
    ],
  });
};

export type TicketClaim = Awaited<ReturnType<typeof getTicketClaims>>[number];

/**
 * Get claim statistics for a ticket.
 */
export const getTicketClaimStats = async (ticketId: string) => {
  const counts = await prisma.bountyClaim.groupBy({
    by: ["status"],
    where: { ticketId },
    _count: true,
  });

  const stats = {
    pending: 0,
    active: 0,
    submitted: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0,
    expired: 0,
  };

  for (const count of counts) {
    const key = count.status.toLowerCase() as keyof typeof stats;
    if (key in stats) {
      stats[key] = count._count;
    }
  }

  return {
    ...stats,
    total: Object.values(stats).reduce((a, b) => a + b, 0),
    awaitingReview: stats.submitted,
  };
};

/**
 * Get the submitted claim for a ticket (for approval workflow).
 */
export const getSubmittedClaim = async (ticketId: string) => {
  return prisma.bountyClaim.findFirst({
    where: {
      ticketId,
      status: BountyClaimStatus.SUBMITTED,
    },
    include: {
      hunterProfile: {
        select: {
          id: true,
          displayName: true,
          avatarUrl: true,
          bio: true,
          totalBounties: true,
          avgRating: true,
          user: {
            select: {
              id: true,
              username: true,
              email: true,
            },
          },
        },
      },
    },
    orderBy: { submittedAt: "asc" }, // First submitted gets priority
  });
};

export type SubmittedClaim = Awaited<ReturnType<typeof getSubmittedClaim>>;
