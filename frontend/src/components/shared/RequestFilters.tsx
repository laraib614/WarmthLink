import { RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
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
import { cn } from "@/lib/utils";
import type {
  AidCategory,
  RequestFiltersState,
  RequestStatus,
  UrgencyLevel,
} from "@/types/warmthlink";
import { CATEGORY_OPTIONS } from "./CategoryChip";
import { STATUS_OPTIONS } from "./StatusBadge";
import { URGENCY_OPTIONS } from "./UrgencyBadge";

export interface RequestFiltersProps {
  filters: RequestFiltersState;
  onChange: (next: RequestFiltersState) => void;
  onReset?: () => void;
  resultCount?: number;
  className?: string;
}

export function countActiveFilters(filters: RequestFiltersState): number {
  let count = 0;
  if (filters.search && filters.search.trim().length > 0) count += 1;
  if (filters.category && filters.category !== "all") count += 1;
  if (filters.status && filters.status !== "all") count += 1;
  if (filters.urgency && filters.urgency !== "all") count += 1;
  return count;
}

export function RequestFilters({
  filters,
  onChange,
  onReset,
  resultCount,
  className,
}: RequestFiltersProps) {
  const activeCount = countActiveFilters(filters);

  const handleReset = () => {
    if (onReset) {
      onReset();
      return;
    }
    onChange({
      search: "",
      category: "all",
      status: "all",
      urgency: "all",
    });
  };

  return (
    <section
      aria-label="Filter aid requests"
      className={cn(
        "rounded-lg border border-border bg-card p-4 shadow-xs sm:p-5",
        className
      )}
    >
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-navy">
          <SlidersHorizontal className="h-4 w-4 text-coral" aria-hidden="true" />
          <span>Filter Requests</span>
          {activeCount > 0 && (
            <span className="rounded-full bg-peach px-2 py-0.5 text-xs font-medium text-navy">
              {activeCount} active
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {typeof resultCount === "number" && (
            <span className="text-xs font-medium text-slate" aria-live="polite">
              {resultCount} {resultCount === 1 ? "request" : "requests"} shown
            </span>
          )}
          {activeCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="h-8 gap-1.5 text-xs text-slate hover:text-navy"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
        <div className="space-y-1.5 sm:col-span-2 lg:col-span-5">
          <Label htmlFor="request-filter-search" className="text-xs text-slate">
            Search
          </Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate"
              aria-hidden="true"
            />
            <Input
              id="request-filter-search"
              type="search"
              value={filters.search ?? ""}
              onChange={(e) => onChange({ ...filters, search: e.target.value })}
              placeholder="Search titles, items, or neighborhood..."
              className="pl-9 pr-9"
            />
            {filters.search && filters.search.length > 0 && (
              <button
                type="button"
                onClick={() => onChange({ ...filters, search: "" })}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate transition-colors hover:bg-muted hover:text-navy cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-1.5 lg:col-span-3">
          <Label htmlFor="request-filter-category" className="text-xs text-slate">
            Category
          </Label>
          <Select
            value={filters.category ?? "all"}
            onValueChange={(value) =>
              onChange({ ...filters, category: value as AidCategory | "all" })
            }
          >
            <SelectTrigger id="request-filter-category" aria-label="Filter by category">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {CATEGORY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5 lg:col-span-2">
          <Label htmlFor="request-filter-status" className="text-xs text-slate">
            Status
          </Label>
          <Select
            value={filters.status ?? "all"}
            onValueChange={(value) =>
              onChange({ ...filters, status: value as RequestStatus | "all" })
            }
          >
            <SelectTrigger id="request-filter-status" aria-label="Filter by status">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5 lg:col-span-2">
          <Label htmlFor="request-filter-urgency" className="text-xs text-slate">
            Urgency (Advisory)
          </Label>
          <Select
            value={filters.urgency ?? "all"}
            onValueChange={(value) =>
              onChange({ ...filters, urgency: value as UrgencyLevel | "all" })
            }
          >
            <SelectTrigger id="request-filter-urgency" aria-label="Filter by advisory urgency">
              <SelectValue placeholder="All levels" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All levels</SelectItem>
              {URGENCY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </section>
  );
}
