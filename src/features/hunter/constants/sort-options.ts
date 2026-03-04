// Sort options for hunter directory - shared between server and client
export const HUNTER_SORT_OPTIONS = [
  { value: "rating-desc", label: "Highest Rated" },
  { value: "rating-asc", label: "Lowest Rated" },
  { value: "bounties-desc", label: "Most Bounties" },
  { value: "bounties-asc", label: "Least Bounties" },
  { value: "earnings-desc", label: "Highest Earnings" },
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
] as const;

export type HunterSortOption = (typeof HUNTER_SORT_OPTIONS)[number]["value"];
