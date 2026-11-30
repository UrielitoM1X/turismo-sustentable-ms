import { httpRequest } from "../httpClient";
import { Experience } from "./catalogService";

export interface WrappedAiSuggestion {
  experience: Experience;
  affinity_score?: number;
  explanation?: string;
}

export type RawAiSuggestion = Experience | WrappedAiSuggestion;

export interface SuggestedExperience extends Experience {
  affinity_score?: number;
  explanation?: string;
}

export interface AiChatResponse {
  assistant_reply?: string;
  suggested_experiences?: RawAiSuggestion[];
}

export function unwrapSuggestedExperiences(
  items: RawAiSuggestion[] | undefined
): SuggestedExperience[] {
  if (!Array.isArray(items)) return [];
  const results: SuggestedExperience[] = [];
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    if ("experience" in item && item.experience && typeof item.experience === "object") {
      if (item.experience.id !== undefined && item.experience.id !== null) {
        results.push({
          ...item.experience,
          affinity_score: item.affinity_score,
          explanation: item.explanation,
        });
      }
      continue;
    }
    const flat = item as Experience;
    if (flat.id !== undefined && flat.id !== null) {
      results.push(flat);
    }
  }
  return results;
}

export const aiService = {
  async askAssistant(
    message: string,
    preferredLanguage: "es" | "en" = "es"
  ): Promise<AiChatResponse> {
    return httpRequest<AiChatResponse>("/api/ai/assistant/chat", {
      method: "POST",
      body: JSON.stringify({
        message,
        preferred_language: preferredLanguage,
      }),
    });
  },
};
