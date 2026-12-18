import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreatePledgePayload } from "@/types/warmthlink";

export function useCreatePledge() {
  const queryClient = useQueryClient();

  return useMutation<{ ok: true; requestId: string }, Error, CreatePledgePayload>({
    mutationFn: async (payload) => {
      // Stubbed until live POST /api/requests/:id/pledge endpoint is wired
      return { ok: true, requestId: payload.requestId };
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["requests"] });
    },
  });
}
