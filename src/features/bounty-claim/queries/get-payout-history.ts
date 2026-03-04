import { prisma } from "@/lib/prisma";

/**
 * Get payout history for a hunter profile.
 */
export const getPayoutHistory = async (hunterProfileId: string) => {
  return prisma.bountyPayout.findMany({
    where: {
      claim: {
        hunterProfileId,
      },
    },
    include: {
      claim: {
        include: {
          ticket: {
            select: {
              id: true,
              title: true,
              bounty: true,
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
    orderBy: {
      createdAt: "desc",
    },
  });
};

export type PayoutHistoryItem = Awaited<
  ReturnType<typeof getPayoutHistory>
>[number];

/**
 * Get payout statistics for a hunter profile.
 */
export const getPayoutStats = async (hunterProfileId: string) => {
  const payouts = await prisma.bountyPayout.findMany({
    where: {
      claim: {
        hunterProfileId,
      },
    },
    select: {
      amountCents: true,
      status: true,
    },
  });

  const stats = {
    totalPaid: 0,
    totalPending: 0,
    totalFailed: 0,
    totalAwaiting: 0,
    payoutCount: payouts.length,
  };

  for (const payout of payouts) {
    if (payout.status === "COMPLETED") {
      stats.totalPaid += payout.amountCents;
    } else if (payout.status === "PENDING" || payout.status === "PROCESSING") {
      stats.totalPending += payout.amountCents;
    } else if (payout.status === "FAILED") {
      stats.totalFailed += payout.amountCents;
    } else if (payout.status === "AWAITING_SETUP") {
      stats.totalAwaiting += payout.amountCents;
    }
  }

  return stats;
};

/**
 * Get count of payouts awaiting setup for a hunter.
 * Useful for showing alerts in the UI.
 */
export const getAwaitingPayoutsCount = async (hunterProfileId: string) => {
  return prisma.bountyPayout.count({
    where: {
      status: "AWAITING_SETUP",
      claim: {
        hunterProfileId,
      },
    },
  });
};
