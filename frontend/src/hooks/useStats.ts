import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/apiClient";
import { envConfig } from "@/lib/env";
import { computeMockStats } from "@/lib/mockData";
import type { StatsResponse } from "@/types/warmthlink";

export function useStats() {
  return useQuery<StatsResponse>({
    queryKey: ["stats"],
    queryFn: async ({ signal }) => {
      if (envConfig.useMockApi) {
        return computeMockStats();
      }
      return apiRequest<StatsResponse>("/api/stats", { signal });
    },
  });
}
