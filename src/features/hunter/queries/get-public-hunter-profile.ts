import { cache } from "react";
import { BountyClaimStatus } from '@/generated/prisma/client';
import { prisma } from "@/lib/prisma";

/**
 * Get a hunter profile by ID for public viewing.
 * Includes stats, recent completed bounties, and reviews.
 */
export const getPublicHunterProfile = cache(async (hunterProfileId: string) => {
  const profile = await prisma.hunterProfile.findUnique({
    where: { id: hunterProfileId },
    include: {
      user: {
        select: {
          id: true,
          username: true,
        },
      },
      // Recent completed bounties
      bountyClaims: {
        where: {
          status: BountyClaimStatus.APPROVED,
        },
        take: 5,
        orderBy: { reviewedAt: "desc" },
        select: {
          id: true,
          reviewedAt: true,
          payout: {
            select: {
              amountCents: true,
            },
          },
          ticket: {
            select: {
              id: true,
              title: true,
              bounty: true,
              organization: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      },
      // Recent reviews
      reviewsReceived: {
        where: {
          isVisible: true,
        },
        take: 5,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          rating: true,
          title: true,
          comment: true,
          tags: true,
          createdAt: true,
          bountyClaim: {
            select: {
              ticket: {
                select: {
                  title: true,
                  organization: {
                    select: {
                      name: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  return profile;
});

export type PublicHunterProfile = NonNullable<
  Awaited<ReturnType<typeof getPublicHunterProfile>>
>;

/**
 * Get hunter profile by username for public viewing.
 */
export const getPublicHunterProfileByUsername = cache(async (username: string) => {
  const user = await prisma.user.findFirst({
    where: { username: { equals: username, mode: "insensitive" } },
    select: {
      hunterProfile: {
        select: {
          id: true,
        },
      },
    },
  });

  if (!user?.hunterProfile) {
    return null;
  }

  return getPublicHunterProfile(user.hunterProfile.id);
});
