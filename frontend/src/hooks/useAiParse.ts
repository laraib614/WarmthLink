import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/apiClient";
import { envConfig } from "@/lib/env";
import type {
  AidCategory,
  AiParseRequest,
  AiParseResponse,
  UrgencyLevel,
} from "@/types/warmthlink";

/**
 * Deterministic local fallback parser used ONLY in dev mock mode when live
 * Groq backend is not yet connected. Always marks output as advisory.
 */
export function buildMockAdvisoryParse(text: string): AiParseResponse {
  const normalized = text.toLowerCase();

  let category: AidCategory = "other";
  if (/coat|jacket|blanket|winter|gloves|socks|clothing/.test(normalized)) {
    category = "winter_clothing";
  } else if (/food|grocer|formula|pantry|meal|rice|bread/.test(normalized)) {
    category = "food";
  } else if (/heater|heat|warmth|radiator|boiler/.test(normalized)) {
    category = "heating";
  } else if (/medicine|medical|first.?aid|insulin|thermometer|bandage/.test(normalized)) {
    category = "medical";
  } else if (/shelter|housing|bed|tent|roof/.test(normalized)) {
    category = "shelter";
  }

  let urgencyAdvisory: UrgencyLevel = "medium";
  if (/urgent|tonight|freezing|infant|elderly|emergency|no heat/.test(normalized)) {
    urgencyAdvisory = "high";
  } else if (/next week|restock|whenever/.test(normalized)) {
    urgencyAdvisory = "low";
  }

  const snippet = text.trim().slice(0, 72);
  const title =
    snippet.length > 10 ? snippet.replace(/[.!?\s]+$/, "") : "Community assistance request";

  return {
    title,
    category,
    items: [category.replace("_", " ") + " essentials"],
    urgencyAdvisory,
    summary: `Advisory draft extracted from requester description (${category.replace("_", " ")}). Please review and edit before submitting.`,
    detectedLanguage: "en",
    advisory: true,
  };
}

export function useAiParse() {
  return useMutation<AiParseResponse, Error, AiParseRequest>({
    mutationFn: async (payload) => {
      const cleaned = payload.text.trim();
      if (cleaned.length < 10) {
        throw new Error("Please enter at least 10 characters so the assistant can extract details.");
      }

      if (envConfig.useMockApi) {
        return buildMockAdvisoryParse(cleaned);
      }

      const response = await apiRequest<AiParseResponse>("/api/ai/parse", {
        method: "POST",
        body: { text: cleaned, targetLanguage: payload.targetLanguage },
        requireAuth: true,
        // Match backend 12s Groq timeout + small network buffer
        timeoutMs: 14_000,
      });

      // Ethics & safety guardrail: enforce advisory flag regardless of upstream payload
      return {
        ...response,
        advisory: true,
      };
    },
  });
}
