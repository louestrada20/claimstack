import { Search } from "lucide-react";
import { Suspense } from "react";
import { Heading } from "@/components/heading";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { BountyCard } from "@/features/bounty-claim/components/bounty-card";
import { MarketplacePagination } from "@/features/bounty-claim/components/marketplace-pagination";
import { MarketplaceSearch } from "@/features/bounty-claim/components/marketplace-search";
import { MarketplaceStats } from "@/features/bounty-claim/components/marketplace-stats";
import { getBookmarkedTicketIds } from "@/features/bounty-claim/queries/get-bookmarks";
import {
  getMarketplaceOrganizations,
  getMarketplaceStats,
  searchBounties,
} from "@/features/bounty-claim/queries/search-bounties";
import { type MarketplaceSearchParamsInput } from "@/features/bounty-claim/types/marketplace-search";
import { getHunterProfile } from "@/features/hunter/queries/get-hunter-profile";

type PageProps = {
  searchParams: Promise<MarketplaceSearchParamsInput>;
};

export default async function HunterMarketplacePage({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;
  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  const hunterProfile = await getHunterProfile(user.id);

  // Fetch data in parallel
  const [searchResult, organizations, stats] = await Promise.all([
    searchBounties(resolvedSearchParams, hunterProfile?.id),
    getMarketplaceOrganizations(),
    getMarketplaceStats(),
  ]);

  const { bounties, total, page, totalPages, hasMore } = searchResult;

  // Fetch bookmarked ticket IDs if hunter has a profile
  const bookmarkedIds = hunterProfile
    ? await getBookmarkedTicketIds(hunterProfile.id, bounties.map((b) => b.id))
    : new Set<string>();

  return (
    <div className="flex-1 flex flex-col gap-y-8">
      <Heading
        title="Bounty Marketplace"
        description="Browse and search available bounties from organizations"
      />

      {/* Stats Overview */}
      <Suspense fallback={<StatsLoading />}>
        <MarketplaceStats
          totalBounties={stats.totalBounties}
          urgentBounties={stats.urgentBounties}
          totalValue={stats.totalValue}
        />
      </Suspense>

      {/* Search and Filters */}
      <MarketplaceSearch organizations={organizations} totalResults={total} />

      {/* Results */}
      {bounties.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Search className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No bounties found</h3>
            <p className="text-muted-foreground text-center max-w-md">
              {total === 0
                ? "There are currently no public bounties available. Check back later or explore other opportunities."
                : "No bounties match your current filters. Try adjusting your search criteria."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {bounties.map((bounty) => (
              <BountyCard
                key={bounty.id}
                bounty={bounty}
                isBookmarked={bookmarkedIds.has(bounty.id)}
                showBookmarkButton={!!hunterProfile}
              />
            ))}
          </div>

          {/* Pagination */}
          <MarketplacePagination page={page} totalPages={totalPages} hasMore={hasMore} />
        </>
      )}
    </div>
  );
}

function StatsLoading() {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <Card key={i}>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-16" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
