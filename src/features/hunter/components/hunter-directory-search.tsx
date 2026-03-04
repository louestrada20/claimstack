"use client";

import { Filter, Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { HUNTER_SORT_OPTIONS } from "../constants/sort-options";

type HunterDirectorySearchProps = {
  skills: string[];
  totalResults: number;
};

export function HunterDirectorySearch({ skills, totalResults }: HunterDirectorySearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Local state for controlled inputs
  const [query, setQuery] = useState(searchParams.get("query") || "");
  const [selectedSkills, setSelectedSkills] = useState<string[]>(
    searchParams.get("skills")?.split(",").filter(Boolean) || []
  );

  // Update URL with new params
  const updateSearchParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());

      Object.entries(updates).forEach(([key, value]) => {
        if (
          value === null ||
          value === "" ||
          value === "rating-desc" ||
          value === "false"
        ) {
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

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      updateSearchParams({ query: newQuery || null });
    }, 300);
  };

  // Skills filter handler
  const handleSkillToggle = (skill: string) => {
    const newSkills = selectedSkills.includes(skill)
      ? selectedSkills.filter((s) => s !== skill)
      : [...selectedSkills, skill];

    setSelectedSkills(newSkills);
    updateSearchParams({ skills: newSkills.length > 0 ? newSkills.join(",") : null });
  };

  const clearFilters = () => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    setQuery("");
    setSelectedSkills([]);
    startTransition(() => {
      router.push(pathname, { scroll: false });
    });
  };

  const activeFilterCount = [
    searchParams.get("query"),
    searchParams.get("skills"),
    searchParams.get("minRating"),
    searchParams.get("minBounties"),
    searchParams.get("availableOnly") === "true",
  ].filter(Boolean).length;

  return (
    <div className="space-y-4">
      {/* Search and Sort Row */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search hunters..."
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
          value={searchParams.get("sort") || "rating-desc"}
          onValueChange={(value) => updateSearchParams({ sort: value })}
        >
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            {HUNTER_SORT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Filter Sheet */}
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
          <SheetContent className="overflow-y-auto">
            <SheetHeader>
              <SheetTitle>Filter Hunters</SheetTitle>
              <SheetDescription>
                Find hunters that match your requirements
              </SheetDescription>
            </SheetHeader>

            <div className="py-6 space-y-6">
              {/* Skills Filter */}
              {skills.length > 0 && (
                <div className="space-y-3">
                  <Label>Skills</Label>
                  <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                    {skills.map((skill) => (
                      <div key={skill} className="flex items-center space-x-2">
                        <Checkbox
                          id={`skill-${skill}`}
                          checked={selectedSkills.includes(skill)}
                          onCheckedChange={() => handleSkillToggle(skill)}
                        />
                        <Label
                          htmlFor={`skill-${skill}`}
                          className="text-sm font-normal cursor-pointer"
                        >
                          {skill}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Minimum Rating */}
              <div className="space-y-3">
                <Label>Minimum Rating</Label>
                <Select
                  value={searchParams.get("minRating") || "0"}
                  onValueChange={(value) =>
                    updateSearchParams({ minRating: value === "0" ? null : value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Any rating" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Any Rating</SelectItem>
                    <SelectItem value="3">3+ Stars</SelectItem>
                    <SelectItem value="4">4+ Stars</SelectItem>
                    <SelectItem value="4.5">4.5+ Stars</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Minimum Bounties */}
              <div className="space-y-3">
                <Label>Minimum Completed Bounties</Label>
                <Select
                  value={searchParams.get("minBounties") || "0"}
                  onValueChange={(value) =>
                    updateSearchParams({ minBounties: value === "0" ? null : value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Any experience" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Any Experience</SelectItem>
                    <SelectItem value="1">1+ Bounties</SelectItem>
                    <SelectItem value="5">5+ Bounties</SelectItem>
                    <SelectItem value="10">10+ Bounties</SelectItem>
                    <SelectItem value="25">25+ Bounties</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Available Only */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Available Only</Label>
                  <p className="text-xs text-muted-foreground">
                    Show only hunters accepting work
                  </p>
                </div>
                <Switch
                  checked={searchParams.get("availableOnly") === "true"}
                  onCheckedChange={(checked) =>
                    updateSearchParams({ availableOnly: checked ? "true" : null })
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

      {/* Results Count */}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">
          {isPending
            ? "Searching..."
            : `${totalResults} hunter${totalResults !== 1 ? "s" : ""} found`}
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
