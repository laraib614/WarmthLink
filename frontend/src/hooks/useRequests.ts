import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/apiClient";
import { envConfig } from "@/lib/env";
import { listMockPublicRequests } from "@/lib/mockData";
import type { PublicAidRequest, RequestFiltersState } from "@/types/warmthlink";

function filterMockRequests(
  items: PublicAidRequest[],
  filters?: RequestFiltersState
): PublicAidRequest[] {
  if (!filters) return items;
  return items.filter((item) => {
    if (filters.category && filters.category !== "all" && item.category !== filters.category) {
      return false;
    }
    if (filters.status && filters.status !== "all" && item.status !== filters.status) {
      return false;
    }
    if (
      filters.urgency &&
      filters.urgency !== "all" &&
      item.urgencyAdvisory !== filters.urgency
    ) {
      return false;
    }
    if (filters.search && filters.search.trim().length > 0) {
      const q = filters.search.toLowerCase();
      const haystack = `${item.title} ${item.description} ${item.neighborhood} ${item.items.join(" ")}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function useRequests(filters?: RequestFiltersState) {
  return useQuery<{ items: PublicAidRequest[] }>({
    queryKey: ["requests", filters ?? {}],
    queryFn: async ({ signal }) => {
      if (envConfig.useMockApi) {
        return { items: filterMockRequests(listMockPublicRequests(), filters) };
      }

      return apiRequest<{ items: PublicAidRequest[] }>("/api/requests", {
        query: {
          category: filters?.category && filters.category !== "all" ? filters.category : undefined,
          status: filters?.status && filters.status !== "all" ? filters.status : undefined,
          urgency: filters?.urgency && filters.urgency !== "all" ? filters.urgency : undefined,
          search: filters?.search?.trim() || undefined,
        },
        signal,
      });
    },
  });
}
