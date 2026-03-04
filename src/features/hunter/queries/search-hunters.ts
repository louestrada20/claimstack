import { Prisma } from '@/generated/prisma/client';
import { prisma } from "@/lib/prisma";
import { type HunterSortOption } from "../constants/sort-options";

// Re-export for backwards compatibility with server-side code
export { HUNTER_SORT_OPTIONS, type HunterSortOption } from "../constants/sort-options";

// Define the hunter profile type for listing
type HunterWithUser = Prisma.HunterProfileGetPayload<{
  select: {
    id: true;
    displayName: true;
    headline: true;
    bio: true;
    avatarUrl: true;
    skills: true;
    isAvailable: true;
    totalBounties: true;
    totalEarnedCents: true;
    avgRating: true;
    totalReviews: true;
    createdAt: true;
    user: {
      select: {
        id: true;
        username: true;
      };
    };
  };
}>;

export type SearchableHunter = HunterWithUser;

export type HunterSearchParams = {
  query?: string;
  skills?: string[];
  minRating?: number;
  minBounties?: number;
  availableOnly?: boolean;
  sort?: HunterSortOption;
  page?: number;
  limit?: number;
};

export type HunterSearchResult = {
  hunters: SearchableHunter[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
};

/**
 * Search and filter hunters in the directory.
 * Supports text search, skills filter, rating filter, and sorting.
 */
export const searchHunters = async (
  params: HunterSearchParams = {}
): Promise<HunterSearchResult> => {
  const {
    query,
    skills,
    minRating,
    minBounties,
    availableOnly = false,
    sort = "rating-desc",
    page = 1,
    limit = 12,
  } = params;

  // Build where clause
  const where: Prisma.HunterProfileWhereInput = {};

  // Text search across display name, headline, bio
  if (query && query.trim()) {
    where.OR = [
      { displayName: { contains: query.trim(), mode: "insensitive" } },
      { headline: { contains: query.trim(), mode: "insensitive" } },
      { bio: { contains: query.trim(), mode: "insensitive" } },
      { user: { username: { contains: query.trim(), mode: "insensitive" } } },
    ];
  }

  // Skills filter - must have at least one matching skill
  if (skills && skills.length > 0) {
    where.skills = { hasSome: skills };
  }

  // Minimum rating filter
  if (minRating !== undefined && minRating > 0) {
    where.avgRating = { gte: minRating };
  }

  // Minimum bounties filter
  if (minBounties !== undefined && minBounties > 0) {
    where.totalBounties = { gte: minBounties };
  }

  // Available only filter
  if (availableOnly) {
    where.isAvailable = true;
  }

  // Build order by clause
  const orderBy: Prisma.HunterProfileOrderByWithRelationInput[] = [];
  switch (sort) {
    case "rating-desc":
      orderBy.push({ avgRating: { sort: "desc", nulls: "last" } });
      break;
    case "rating-asc":
      orderBy.push({ avgRating: { sort: "asc", nulls: "last" } });
      break;
    case "bounties-desc":
      orderBy.push({ totalBounties: "desc" });
      break;
    case "bounties-asc":
      orderBy.push({ totalBounties: "asc" });
      break;
    case "earnings-desc":
      orderBy.push({ totalEarnedCents: "desc" });
      break;
    case "newest":
      orderBy.push({ createdAt: "desc" });
      break;
    case "oldest":
      orderBy.push({ createdAt: "asc" });
      break;
    default:
      orderBy.push({ avgRating: { sort: "desc", nulls: "last" } });
  }

  // Secondary sort by created date
  if (sort !== "newest" && sort !== "oldest") {
    orderBy.push({ createdAt: "desc" });
  }

  // Pagination
  const skip = (page - 1) * limit;

  // Get total count for pagination
  const total = await prisma.hunterProfile.count({ where });

  // Fetch hunters
  const hunters = await prisma.hunterProfile.findMany({
    where,
    select: {
      id: true,
      displayName: true,
      headline: true,
      bio: true,
      avatarUrl: true,
      skills: true,
      isAvailable: true,
      totalBounties: true,
      totalEarnedCents: true,
      avgRating: true,
      totalReviews: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          username: true,
        },
      },
    },
    orderBy,
    skip,
    take: limit,
  });

  const totalPages = Math.ceil(total / limit);

  return {
    hunters,
    total,
    page,
    limit,
    totalPages,
    hasMore: page < totalPages,
  };
};

/**
 * Get all unique skills from hunter profiles for filter dropdown.
 */
export const getHunterSkills = async (): Promise<string[]> => {
  const profiles = await prisma.hunterProfile.findMany({
    select: { skills: true },
  });

  // Flatten and deduplicate skills
  const allSkills = profiles.flatMap((p) => p.skills);
  const uniqueSkills = [...new Set(allSkills)].sort();

  return uniqueSkills;
};

/**
 * Get hunter directory statistics.
 */
export const getHunterDirectoryStats = async () => {
  const [totalHunters, availableHunters, avgRating] = await Promise.all([
    prisma.hunterProfile.count(),
    prisma.hunterProfile.count({ where: { isAvailable: true } }),
    prisma.hunterProfile.aggregate({
      where: { avgRating: { not: null } },
      _avg: { avgRating: true },
    }),
  ]);

  return {
    totalHunters,
    availableHunters,
    avgRating: avgRating._avg.avgRating,
  };
};
