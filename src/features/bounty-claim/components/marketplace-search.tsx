"use client";

import { Filter, Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
  DEADLINE_FILTER_OPTIONS,
  MARKETPLACE_SORT_OPTIONS,
} from "../types/marketplace-search";

type MarketplaceOrganization = {
  id: string;
  name: string;
  avgRating: number | null;
  bountyCount: number;
};

type MarketplaceSearchProps = {
  organizations: MarketplaceOrganization[];
  totalResults: number;
};

export function MarketplaceSearch({ organizations, totalResults }: MarketplaceSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Derive initial values from searchParams (no state sync needed)
  const initialValues = useMemo(
    () => ({
      query: searchParams.get("query") || "",
      minBounty: searchParams.get("minBounty") || "",
      maxBounty: searchParams.get("maxBounty") || "",
    }),
    [searchParams]
  );

  // Local state for controlled inputs - initialized from URL
  const [query, setQuery] = useState(initialValues.query);
  const [minBounty, setMinBounty] = useState(initialValues.minBounty);
  const [maxBounty, setMaxBounty] = useState(initialValues.maxBounty);

  // Update URL with new params
  const updateSearchParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());

      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "" || value === "all" || value === "bounty-desc") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      });

      // Reset to page 1 when filters change
      params.delete("page");

      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`, { scroll: false });
      });
    },
    [pathname, router, searchParams]
  );

  // Debounced search handler
  const handleQueryChange = (newQuery: string) => {
    setQuery(newQuery);

    // Clear existing timeout
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Set new debounced update
    debounceRef.current = setTimeout(() => {
      updateSearchParams({ query: newQuery || null });
    }, 300);
  };

  const handleBountyRangeApply = () => {
    updateSearchParams({
      minBounty: minBounty || null,
      maxBounty: maxBounty || null,
    });
  };

  const clearFilters = () => {
    // Clear debounce timeout if any
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    setQuery("");
    setMinBounty("");
    setMaxBounty("");
    startTransition(() => {
      router.push(pathname, { scroll: false });
    });
  };

  const activeFilterCount = [
    searchParams.get("query"),
    searchParams.get("minBounty"),
    searchParams.get("maxBounty"),
    searchParams.get("deadline") && searchParams.get("deadline") !== "all",
    searchParams.get("organizationId"),
    searchParams.get("hideClaimed"),
  ].filter(Boolean).length;

  return (
    <div className="space-y-4">
      {/* Search and Sort Row */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search bounties..."
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            className="pl-9"
          />
          {query && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
              onClick={() => handleQueryChange("")}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Sort Dropdown */}
        <Select
          value={searchParams.get("sort") || "bounty-desc"}
          onValueChange={(value) => updateSearchParams({ sort: value })}
        >
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            {MARKETPLACE_SORT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Filter Sheet (Mobile/Desktop) */}
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" className="gap-2">
              <Filter className="h-4 w-4" />
              Filters
              {activeFilterCount > 0 && (
                <span className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground">
                  {activeFilterCount}
                </span>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Filter Bounties</SheetTitle>
              <SheetDescription>
                Narrow down bounties to find the perfect match
              </SheetDescription>
            </SheetHeader>

            <div className="py-6 space-y-6">
              {/* Bounty Range */}
              <div className="space-y-3">
                <Label>Bounty Range ($)</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    placeholder="Min"
                    value={minBounty}
                    onChange={(e) => setMinBounty(e.target.value)}
                    min={0}
                    step={10}
                  />
                  <span className="text-muted-foreground">to</span>
                  <Input
                    type="number"
                    placeholder="Max"
                    value={maxBounty}
                    onChange={(e) => setMaxBounty(e.target.value)}
                    min={0}
                    step={10}
                  />
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleBountyRangeApply}
                  className="w-full"
                >
                  Apply Range
                </Button>
              </div>

              {/* Deadline Filter */}
              <div className="space-y-3">
                <Label>Deadline</Label>
                <Select
                  value={searchParams.get("deadline") || "all"}
                  onValueChange={(value) => updateSearchParams({ deadline: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Any deadline" />
                  </SelectTrigger>
                  <SelectContent>
                    {DEADLINE_FILTER_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Organization Filter */}
              {organizations.length > 0 && (
                <div className="space-y-3">
                  <Label>Organization</Label>
                  <Select
                    value={searchParams.get("organizationId") || "all"}
                    onValueChange={(value) =>
                      updateSearchParams({ organizationId: value === "all" ? null : value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="All organizations" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Organizations</SelectItem>
                      {organizations.map((org) => (
                        <SelectItem key={org.id} value={org.id}>
                          {org.name} ({org.bountyCount})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Hide Claimed */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Hide Claimed</Label>
                  <p className="text-xs text-muted-foreground">
                    Hide bounties you&apos;ve already claimed
                  </p>
                </div>
                <Switch
                  checked={searchParams.get("hideClaimed") === "true"}
                  onCheckedChange={(checked) =>
                    updateSearchParams({ hideClaimed: checked ? "true" : null })
                  }
                />
              </div>
            </div>

            <SheetFooter className="gap-2">
              <SheetClose asChild>
                <Button variant="outline" onClick={clearFilters}>
                  Clear All
                </Button>
              </SheetClose>
              <SheetClose asChild>
                <Button>Done</Button>
              </SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>

      {/* Results Count and Active Filters */}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">
          {isPending ? "Searching..." : `${totalResults} bounty${totalResults !== 1 ? "ies" : ""} found`}
        </span>

        {activeFilterCount > 0 && (
          <>
            <span className="text-muted-foreground">·</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-auto py-1 px-2 text-muted-foreground hover:text-foreground"
              onClick={clearFilters}
            >
              Clear filters
              <X className="ml-1 h-3 w-3" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
