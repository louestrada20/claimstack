import { BountyClaimStatus } from '@/generated/prisma/client';
import { prisma } from "@/lib/prisma";

export type HunterClaim = Awaited<ReturnType<typeof getHunterActiveClaims>>[number];

/**
 * Get all active claims for a hunter (PENDING, ACTIVE, SUBMITTED).
 */
export const getHunterActiveClaims = async (hunterProfileId: string) => {
  const claims = await prisma.bountyClaim.findMany({
    where: {
      hunterProfileId,
      status: {
        in: [
          BountyClaimStatus.PENDING,
          BountyClaimStatus.ACTIVE,
          BountyClaimStatus.SUBMITTED,
        ],
      },
    },
    include: {
      ticket: {
        include: {
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
    orderBy: [
      { status: "asc" }, // PENDING first, then ACTIVE, then SUBMITTED
      { updatedAt: "desc" },
    ],
  });

  return claims;
};

/**
 * Get all completed claims for a hunter (APPROVED, REJECTED, CANCELLED, EXPIRED).
 */
export const getHunterCompletedClaims = async (hunterProfileId: string) => {
  const claims = await prisma.bountyClaim.findMany({
    where: {
      hunterProfileId,
      status: {
        in: [
          BountyClaimStatus.APPROVED,
          BountyClaimStatus.REJECTED,
          BountyClaimStatus.CANCELLED,
          BountyClaimStatus.EXPIRED,
        ],
      },
    },
    include: {
      ticket: {
        include: {
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
    take: 50, // Limit history
  });

  return claims;
};

/**
 * Get a single claim with full details.
 */
export const getClaimDetails = async (claimId: string) => {
  const claim = await prisma.bountyClaim.findUnique({
    where: { id: claimId },
    include: {
      ticket: {
        include: {
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
          user: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
            },
          },
          comments: {
            orderBy: { createdAt: "desc" },
            take: 10,
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                },
              },
            },
          },
        },
      },
      hunterProfile: {
        select: {
          id: true,
          userId: true,
          displayName: true,
          avatarUrl: true,
        },
      },
    },
  });

  return claim;
};

/**
 * Get claim statistics for a hunter.
 */
export const getHunterClaimStats = async (hunterProfileId: string) => {
  const totalCounts = await prisma.bountyClaim.groupBy({
    by: ["status"],
    where: { hunterProfileId },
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

  for (const count of totalCounts) {
    const key = count.status.toLowerCase() as keyof typeof stats;
    if (key in stats) {
      stats[key] = count._count;
    }
  }

  return {
    ...stats,
    totalActive: stats.pending + stats.active + stats.submitted,
    totalCompleted: stats.approved + stats.rejected + stats.cancelled + stats.expired,
    successRate:
      stats.approved + stats.rejected > 0
        ? Math.round((stats.approved / (stats.approved + stats.rejected)) * 100)
        : null,
  };
};
