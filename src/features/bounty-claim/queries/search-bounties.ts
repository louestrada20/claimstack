import { BountyClaimStatus, Prisma } from '@/generated/prisma/client';
import { prisma } from "@/lib/prisma";
import { toCent } from "@/utils/currency";
import {
  MarketplaceSearchParams,
  type MarketplaceSearchParamsInput,
  MarketplaceSearchResult,
  marketplaceSearchSchema,
} from "../types/marketplace-search";

// Define the bounty type explicitly to avoid circular reference
type BountyWithRelations = Prisma.TicketGetPayload<{
  include: {
    organization: {
      select: {
        id: true;
        name: true;
        avgRating: true;
        totalReviews: true;
      };
    };
    user: {
      select: {
        id: true;
        username: true;
      };
    };
    bountyClaims: {
      select: {
        id: true;
        hunterProfileId: true;
        status: true;
      };
    };
    _count: {
      select: {
        bountyClaims: true;
        comments: true;
      };
    };
  };
}>;

export type SearchableBounty = BountyWithRelations & {
  activeClaimsCount: number;
  hasUserClaim: boolean;
};

// Helper to format date as ISO string for comparison (deadline is stored as YYYY-MM-DD string)
const toDateString = (date: Date): string => {
  return date.toISOString().split("T")[0];
};

/**
 * Search and filter available bounties in the marketplace.
 * Supports text search, bounty range, deadline filters, and sorting.
 */
export const searchBounties = async (
  params: MarketplaceSearchParamsInput,
  hunterProfileId?: string
): Promise<MarketplaceSearchResult<SearchableBounty>> => {
  // Parse and validate params
  const parsed = marketplaceSearchSchema.safeParse(params);
  const searchParams: MarketplaceSearchParams = parsed.success
    ? parsed.data
    : {
        query: "",
        deadline: "all",
        sort: "bounty-desc",
        hideClaimed: false,
        page: 1,
        limit: 12,
      };

  const { query, minBounty, maxBounty, deadline, sort, hideClaimed, organizationId, page, limit } =
    searchParams;

  // Build where clause
  const where: Prisma.TicketWhereInput = {
    isPublic: true,
    status: "OPEN",
  };

  // Text search across title and content
  if (query && query.trim()) {
    where.OR = [
      { title: { contains: query.trim(), mode: "insensitive" } },
      { content: { contains: query.trim(), mode: "insensitive" } },
      { organization: { name: { contains: query.trim(), mode: "insensitive" } } },
    ];
  }

  // Bounty range filter (convert to cents)
  if (minBounty !== undefined) {
    where.bounty = { ...((where.bounty as object) || {}), gte: toCent(minBounty) };
  }
  if (maxBounty !== undefined) {
    where.bounty = { ...((where.bounty as object) || {}), lte: toCent(maxBounty) };
  }

  // Deadline filter (deadline is stored as YYYY-MM-DD string)
  const now = new Date();
  const todayStr = toDateString(now);
  switch (deadline) {
    case "today":
      where.deadline = todayStr;
      break;
    case "week": {
      const weekFromNow = new Date(now);
      weekFromNow.setDate(weekFromNow.getDate() + 7);
      where.deadline = { gte: todayStr, lte: toDateString(weekFromNow) };
      break;
    }
    case "month": {
      const monthFromNow = new Date(now);
      monthFromNow.setMonth(monthFromNow.getMonth() + 1);
      where.deadline = { gte: todayStr, lte: toDateString(monthFromNow) };
      break;
    }
    case "overdue":
      where.deadline = { lt: todayStr };
      break;
    // 'all' - no deadline filter
  }

  // Organization filter
  if (organizationId) {
    where.organizationId = organizationId;
  }

  // Build order by clause
  const orderBy: Prisma.TicketOrderByWithRelationInput[] = [];
  switch (sort) {
    case "bounty-desc":
      orderBy.push({ bounty: "desc" });
      break;
    case "bounty-asc":
      orderBy.push({ bounty: "asc" });
      break;
    case "deadline-asc":
      orderBy.push({ deadline: "asc" });
      break;
    case "deadline-desc":
      orderBy.push({ deadline: "desc" });
      break;
    case "created-desc":
      orderBy.push({ createdAt: "desc" });
      break;
    case "created-asc":
      orderBy.push({ createdAt: "asc" });
      break;
    case "claims-asc":
    case "claims-desc":
      // We'll sort this in memory after fetching
      orderBy.push({ createdAt: "desc" });
      break;
    default:
      orderBy.push({ bounty: "desc" });
  }

  // Secondary sort by created date
  if (sort !== "created-desc" && sort !== "created-asc") {
    orderBy.push({ createdAt: "desc" });
  }

  // Pagination
  const skip = (page - 1) * limit;

  // Get total count for pagination
  const total = await prisma.ticket.count({ where });

  // Fetch bounties
  const bounties = await prisma.ticket.findMany({
    where,
    include: {
      organization: {
        select: {
          id: true,
          name: true,
          avgRating: true,
          totalReviews: true,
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
    orderBy,
    skip,
    take: limit,
  });

  // Add computed fields
  let enrichedBounties = bounties.map((bounty) => ({
    ...bounty,
    activeClaimsCount: bounty.bountyClaims.length,
    hasUserClaim: hunterProfileId
      ? bounty.bountyClaims.some((claim) => claim.hunterProfileId === hunterProfileId)
      : false,
  }));

  // Filter out claimed if requested
  if (hideClaimed && hunterProfileId) {
    enrichedBounties = enrichedBounties.filter((b) => !b.hasUserClaim);
  }

  // Sort by claims count if requested (in memory)
  if (sort === "claims-asc") {
    enrichedBounties.sort((a, b) => a.activeClaimsCount - b.activeClaimsCount);
  } else if (sort === "claims-desc") {
    enrichedBounties.sort((a, b) => b.activeClaimsCount - a.activeClaimsCount);
  }

  const totalPages = Math.ceil(total / limit);

  return {
    bounties: enrichedBounties,
    total,
    page,
    limit,
    totalPages,
    hasMore: page < totalPages,
  };
};

/**
 * Get unique organizations that have public bounties for filter dropdown.
 */
export const getMarketplaceOrganizations = async () => {
  const organizations = await prisma.organization.findMany({
    where: {
      tickets: {
        some: {
          isPublic: true,
          status: "OPEN",
        },
      },
    },
    select: {
      id: true,
      name: true,
      avgRating: true,
      _count: {
        select: {
          tickets: {
            where: {
              isPublic: true,
              status: "OPEN",
            },
          },
        },
      },
    },
    orderBy: {
      name: "asc",
    },
  });

  return organizations.map((org) => ({
    id: org.id,
    name: org.name,
    avgRating: org.avgRating,
    bountyCount: org._count.tickets,
  }));
};

/**
 * Get bounty statistics for marketplace overview.
 */
export const getMarketplaceStats = async () => {
  const now = new Date();
  const todayStr = toDateString(now);
  const weekFromNow = new Date(now);
  weekFromNow.setDate(weekFromNow.getDate() + 7);
  const weekStr = toDateString(weekFromNow);

  const [totalBounties, urgentBounties, totalValue] = await Promise.all([
    prisma.ticket.count({
      where: { isPublic: true, status: "OPEN" },
    }),
    prisma.ticket.count({
      where: {
        isPublic: true,
        status: "OPEN",
        deadline: { lte: weekStr, gte: todayStr },
      },
    }),
    prisma.ticket.aggregate({
      where: { isPublic: true, status: "OPEN" },
      _sum: { bounty: true },
    }),
  ]);

  return {
    totalBounties,
    urgentBounties,
    totalValue: totalValue._sum.bounty || 0,
  };
};
