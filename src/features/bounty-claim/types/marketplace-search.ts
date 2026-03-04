import { z } from "zod";

// Sort options for marketplace
export const MARKETPLACE_SORT_OPTIONS = [
  { value: "bounty-desc", label: "Highest Bounty" },
  { value: "bounty-asc", label: "Lowest Bounty" },
  { value: "deadline-asc", label: "Deadline (Soonest)" },
  { value: "deadline-desc", label: "Deadline (Latest)" },
  { value: "created-desc", label: "Newest First" },
  { value: "created-asc", label: "Oldest First" },
  { value: "claims-asc", label: "Least Competition" },
  { value: "claims-desc", label: "Most Popular" },
] as const;

export type MarketplaceSortOption = (typeof MARKETPLACE_SORT_OPTIONS)[number]["value"];

// Deadline filter options
export const DEADLINE_FILTER_OPTIONS = [
  { value: "all", label: "Any Deadline" },
  { value: "today", label: "Due Today" },
  { value: "week", label: "This Week" },
  { value: "month", label: "This Month" },
  { value: "overdue", label: "Overdue" },
] as const;

export type DeadlineFilterOption = (typeof DEADLINE_FILTER_OPTIONS)[number]["value"];

// Search schema with validation
export const marketplaceSearchSchema = z.object({
  query: z.string().optional().default(""),
  minBounty: z.coerce.number().min(0).optional(),
  maxBounty: z.coerce.number().min(0).optional(),
  deadline: z.enum(["all", "today", "week", "month", "overdue"]).optional().default("all"),
  sort: z.enum([
    "bounty-desc",
    "bounty-asc",
    "deadline-asc",
    "deadline-desc",
    "created-desc",
    "created-asc",
    "claims-asc",
    "claims-desc",
  ]).optional().default("bounty-desc"),
  hideClaimed: z.coerce.boolean().optional().default(false),
  organizationId: z.string().optional(),
  page: z.coerce.number().min(1).optional().default(1),
  limit: z.coerce.number().min(1).max(50).optional().default(12),
});

export type MarketplaceSearchParams = z.infer<typeof marketplaceSearchSchema>;

// Parsed search params from URL
export type MarketplaceSearchParamsInput = {
  query?: string;
  minBounty?: string;
  maxBounty?: string;
  deadline?: string;
  sort?: string;
  hideClaimed?: string;
  organizationId?: string;
  page?: string;
  limit?: string;
};

// Result type with pagination
export type MarketplaceSearchResult<T> = {
  bounties: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
};
