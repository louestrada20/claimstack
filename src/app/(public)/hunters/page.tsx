import { Users } from "lucide-react";
import { Heading } from "@/components/heading";
import { Card, CardContent } from "@/components/ui/card";
import { HunterCard } from "@/features/hunter/components/hunter-card";
import { HunterDirectorySearch } from "@/features/hunter/components/hunter-directory-search";
import { HunterDirectoryStats } from "@/features/hunter/components/hunter-directory-stats";
import {
  getHunterDirectoryStats,
  getHunterSkills,
  type HunterSearchParams,
  searchHunters,
} from "@/features/hunter/queries/search-hunters";

type PageProps = {
  searchParams: Promise<{
    query?: string;
    skills?: string;
    minRating?: string;
    minBounties?: string;
    availableOnly?: string;
    sort?: string;
    page?: string;
  }>;
};

export default async function HunterDirectoryPage({ searchParams }: PageProps) {
  const params = await searchParams;

  // Parse search params
  const searchConfig: HunterSearchParams = {
    query: params.query,
    skills: params.skills?.split(",").filter(Boolean),
    minRating: params.minRating ? parseFloat(params.minRating) : undefined,
    minBounties: params.minBounties ? parseInt(params.minBounties, 10) : undefined,
    availableOnly: params.availableOnly === "true",
    sort: params.sort as HunterSearchParams["sort"],
    page: params.page ? parseInt(params.page, 10) : 1,
    limit: 12,
  };

  // Fetch data in parallel
  const [searchResult, skills, stats] = await Promise.all([
    searchHunters(searchConfig),
    getHunterSkills(),
    getHunterDirectoryStats(),
  ]);

  const { hunters, total, page, totalPages } = searchResult;

  return (
    <div className="flex-1 flex flex-col gap-y-8">
      <Heading
        title="Hunter Directory"
        description="Discover talented bounty hunters for your projects"
      />

      {/* Stats Overview */}
      <HunterDirectoryStats
        totalHunters={stats.totalHunters}
        availableHunters={stats.availableHunters}
        avgRating={stats.avgRating}
      />

      {/* Search and Filters */}
      <HunterDirectorySearch skills={skills} totalResults={total} />

      {/* Results */}
      {hunters.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No hunters found</h3>
            <p className="text-muted-foreground text-center max-w-md">
              {total === 0
                ? "No hunters have registered yet. Check back later!"
                : "No hunters match your current filters. Try adjusting your search criteria."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {hunters.map((hunter) => (
              <HunterCard key={hunter.id} hunter={hunter} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <HunterPagination
              currentPage={page}
              totalPages={totalPages}
              searchParams={params}
            />
          )}
        </>
      )}
    </div>
  );
}

// Simple pagination component
function HunterPagination({
  currentPage,
  totalPages,
  searchParams,
}: {
  currentPage: number;
  totalPages: number;
  searchParams: Record<string, string | undefined>;
}) {
  const buildUrl = (page: number) => {
    const params = new URLSearchParams();
    Object.entries(searchParams).forEach(([key, value]) => {
      if (value && key !== "page") {
        params.set(key, value);
      }
    });
    if (page > 1) {
      params.set("page", page.toString());
    }
    const queryString = params.toString();
    return queryString ? `/hunters?${queryString}` : "/hunters";
  };

  return (
    <div className="flex justify-center gap-2">
      {currentPage > 1 && (
        <a
          href={buildUrl(currentPage - 1)}
          className="px-4 py-2 border rounded-md hover:bg-muted transition-colors"
        >
          Previous
        </a>
      )}
      <span className="px-4 py-2 text-muted-foreground">
        Page {currentPage} of {totalPages}
      </span>
      {currentPage < totalPages && (
        <a
          href={buildUrl(currentPage + 1)}
          className="px-4 py-2 border rounded-md hover:bg-muted transition-colors"
        >
          Next
        </a>
      )}
    </div>
  );
}
