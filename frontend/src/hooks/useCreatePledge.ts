import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/apiClient";
import { envConfig } from "@/lib/env";
import type { CreatePledgePayload } from "@/types/warmthlink";

export function useCreatePledge() {
  const queryClient = useQueryClient();

  return useMutation<{ ok: true; requestId: string }, Error, CreatePledgePayload>({
    mutationFn: async (payload) => {
      if (envConfig.useMockApi) {
        return { ok: true, requestId: payload.requestId };
      }

      await apiRequest(`/api/requests/${encodeURIComponent(payload.requestId)}/pledge`, {
        method: "POST",
        body: {
          message: payload.message,
          offeredItems: payload.offeredItems,
          estimatedDropoffWindow: payload.estimatedDropoffWindow,
        },
        requireAuth: true,
      });

      return { ok: true, requestId: payload.requestId };
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["requests"] });
      void queryClient.invalidateQueries({ queryKey: ["request", variables.requestId] });
    },
  });
}
