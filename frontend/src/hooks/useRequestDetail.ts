import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { ApiError, apiRequest } from "@/lib/apiClient";
import { envConfig } from "@/lib/env";
import { getMockRequestDetail } from "@/lib/mockData";
import type { AidRequestDetail } from "@/types/warmthlink";

export function useRequestDetail(requestId: string | undefined) {
  const { user, isAuthenticated } = useAuth();

  return useQuery<AidRequestDetail>({
    queryKey: ["request", requestId, user?.sub ?? "anon", user?.primaryRole ?? "anon"],
    enabled: Boolean(requestId),
    queryFn: async ({ signal }) => {
      if (!requestId) {
        throw new ApiError("Request ID is required.", 400, "MISSING_ID");
      }

      if (envConfig.useMockApi) {
        const found = getMockRequestDetail(requestId, user);
        if (!found) {
          throw new ApiError("Aid request not found.", 404, "NOT_FOUND");
        }
        return found;
      }

      const encodedId = encodeURIComponent(requestId);
      if (isAuthenticated) {
        return apiRequest<AidRequestDetail>(`/api/requests/${encodedId}/authorized`, {
          requireAuth: true,
          signal,
        });
      }

      return apiRequest<AidRequestDetail>(`/api/requests/${encodedId}`, {
        signal,
      });
    },
  });
}
