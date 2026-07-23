import type { AIProvider } from "./provider";
import { createOpenAIProvider } from "./openaiProvider";

let cached: AIProvider | null = null;

/**
 * Returns the configured AI provider. Only OpenAI is implemented today (AI_PROVIDER=openai);
 * switching to Anthropic or Gemini later is a new *Provider.ts file plus a case here — no
 * changes needed at call sites, since they only depend on the AIProvider interface.
 */
export function getAIProvider(): AIProvider {
  if (cached) return cached;

  const providerName = process.env.AI_PROVIDER || "openai";
  switch (providerName) {
    case "openai":
      cached = createOpenAIProvider();
      return cached;
    default:
      throw new Error(`Unknown AI_PROVIDER: ${providerName}`);
  }
}

export type { AIProvider, ChatMessage, WorkoutGenerationParams, GeneratedWorkoutExercise } from "./provider";
