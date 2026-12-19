import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/apiClient";
import { envConfig } from "@/lib/env";
import { addMockRequest } from "@/lib/mockData";
import type { CreateAidRequestPayload, PublicAidRequest } from "@/types/warmthlink";

export function useCreateRequest() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation<PublicAidRequest, Error, CreateAidRequestPayload>({
    mutationFn: async (payload) => {
      if (envConfig.useMockApi) {
        return addMockRequest(payload, user?.sub);
      }

      return apiRequest<PublicAidRequest>("/api/requests", {
        method: "POST",
        body: payload,
        requireAuth: true,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["requests"] });
      void queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}
