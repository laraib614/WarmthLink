import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiError, apiRequest } from "@/lib/apiClient";
import { envConfig } from "@/lib/env";
import { updateMockRequestStatus } from "@/lib/mockData";
import type { AidRequestDetail, UpdateRequestStatusPayload } from "@/types/warmthlink";

export function useUpdateRequestStatus() {
  const queryClient = useQueryClient();

  return useMutation<AidRequestDetail, Error, UpdateRequestStatusPayload>({
    mutationFn: async (payload) => {
      if (envConfig.useMockApi) {
        const updated = updateMockRequestStatus(payload);
        if (!updated) {
          throw new ApiError("Aid request not found.", 404, "NOT_FOUND");
        }
        return updated;
      }

      return apiRequest<AidRequestDetail>(
        `/api/requests/${encodeURIComponent(payload.requestId)}/status`,
        {
          method: "PATCH",
          body: {
            status: payload.status,
            ...(payload.assignedVolunteerId !== undefined
              ? { assignedVolunteerId: payload.assignedVolunteerId }
              : {}),
          },
          requireAuth: true,
        }
      );
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["requests"] });
      void queryClient.invalidateQueries({ queryKey: ["request", variables.requestId] });
      void queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}
