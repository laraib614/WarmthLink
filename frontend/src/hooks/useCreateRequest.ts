import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateAidRequestPayload, PublicAidRequest } from "@/types/warmthlink";

export function useCreateRequest() {
  const queryClient = useQueryClient();

  return useMutation<PublicAidRequest, Error, CreateAidRequestPayload>({
    mutationFn: async (payload) => {
      // Stubbed until live POST /api/requests endpoint is wired
      return {
        id: `req-${Date.now()}`,
        title: payload.title,
        description: payload.description,
        category: payload.category,
        items: payload.items,
        status: "pending",
        urgencyAdvisory: "medium",
        advisory: true,
        neighborhood: payload.neighborhood,
        approxLat: payload.approxLat ?? 40.75,
        approxLng: payload.approxLng ?? -73.98,
        createdAt: new Date().toISOString(),
      };
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["requests"] });
      void queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}
