import { useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/apiClient";
import { envConfig } from "@/lib/env";
import type { GeocodeRequest, GeocodeResponse } from "@/types/warmthlink";

const MIN_GEOCODE_INTERVAL_MS = 1_100;

export function useGeocode() {
  const lastCallAtRef = useRef<number>(0);

  return useMutation<GeocodeResponse, Error, GeocodeRequest>({
    mutationFn: async ({ query }) => {
      const cleaned = query.trim();
      if (cleaned.length < 3) {
        throw new Error("Enter at least 3 characters to search a neighbourhood or area.");
      }

      // Client-side courtesy throttle aligned with OpenStreetMap Nominatim 1 req/sec policy
      const now = Date.now();
      if (now - lastCallAtRef.current < MIN_GEOCODE_INTERVAL_MS) {
        throw new Error("Please wait a moment before searching another location.");
      }
      lastCallAtRef.current = now;

      if (envConfig.useMockApi) {
        return {
          approxLat: 40.75,
          approxLng: -73.98,
          displayName: `${cleaned} (Approximate Neighbourhood)`,
        };
      }

      return apiRequest<GeocodeResponse>("/api/geocode", {
        method: "POST",
        body: { query: cleaned },
        requireAuth: true,
        timeoutMs: 10_000,
      });
    },
  });
}
