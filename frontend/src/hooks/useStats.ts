import { useQuery } from "@tanstack/react-query";
import { MOCK_STATS } from "@/lib/mockData";
import type { StatsResponse } from "@/types/warmthlink";

export function useStats() {
  return useQuery<StatsResponse>({
    queryKey: ["stats"],
    queryFn: async () => {
      // Stubbed with mock data until live /api/stats endpoint is wired
      return MOCK_STATS;
    },
  });
}
