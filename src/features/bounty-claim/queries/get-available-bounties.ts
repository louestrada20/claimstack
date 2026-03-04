import { BountyClaimStatus } from '@/generated/prisma/client';
import { prisma } from "@/lib/prisma";

export type AvailableBounty = Awaited<ReturnType<typeof getAvailableBounties>>[number];

/**
 * Get all public tickets that are open for bounty claims.
 * Excludes tickets where the hunter already has an active claim.
 */
export const getAvailableBounties = async (hunterProfileId?: string) => {
  const bounties = await prisma.ticket.findMany({
    where: {
      isPublic: true,
      status: "OPEN",
    },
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
        },
      },
      bountyClaims: {
        where: {
          status: {
            in: [
              BountyClaimStatus.PENDING,
              BountyClaimStatus.ACTIVE,
              BountyClaimStatus.SUBMITTED,
            ],
          },
        },
        select: {
          id: true,
          hunterProfileId: true,
          status: true,
        },
      },
      _count: {
        select: {
          bountyClaims: true,
          comments: true,
        },
      },
    },
    orderBy: [
      { bounty: "desc" },
      { createdAt: "desc" },
    ],
  });

  // Add computed fields
  return bounties.map((bounty) => ({
    ...bounty,
    activeClaimsCount: bounty.bountyClaims.length,
    hasUserClaim: hunterProfileId
      ? bounty.bountyClaims.some((claim) => claim.hunterProfileId === hunterProfileId)
      : false,
  }));
};

/**
 * Get a single public ticket with full details for the bounty detail page.
 */
export const getBountyDetails = async (ticketId: string, hunterProfileId?: string) => {
  const ticket = await prisma.ticket.findUnique({
    where: {
      id: ticketId,
      isPublic: true,
    },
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
      bountyClaims: {
        where: {
          status: {
            in: [
              BountyClaimStatus.PENDING,
              BountyClaimStatus.ACTIVE,
              BountyClaimStatus.SUBMITTED,
            ],
          },
        },
        include: {
          hunterProfile: {
            select: {
              id: true,
              displayName: true,
              avatarUrl: true,
              totalBounties: true,
              avgRating: true,
            },
          },
        },
      },
      _count: {
        select: {
          bountyClaims: true,
          comments: true,
        },
      },
    },
  });

  if (!ticket) {
    return null;
  }

  // Find user's claim if they have one
  const userClaim = hunterProfileId
    ? ticket.bountyClaims.find((claim) => claim.hunterProfileId === hunterProfileId)
    : null;

  return {
    ...ticket,
    activeClaimsCount: ticket.bountyClaims.length,
    userClaim,
  };
};
