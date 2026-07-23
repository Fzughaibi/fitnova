/**
 * Provider-agnostic AI interface. `streamChatCompletion` powers the AI Coach chat (live, with
 * OPENAI_API_KEY configured); `generateWorkoutPlan`/`analyzeMealImage` remain seams for later
 * features. Swapping to Anthropic or Gemini means adding a new file here and changing
 * AI_PROVIDER, not touching any call site.
 */
export type ChatContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string | ChatContentPart[];
}

export interface WorkoutGenerationParams {
  goal: string;
  category: "GYM" | "HOME" | "CARDIO";
  experienceLevel?: "beginner" | "intermediate" | "advanced";
  availableMinutes?: number;
}

export interface GeneratedWorkoutExercise {
  name: string;
  sets?: number;
  reps?: number;
  durationSeconds?: number;
}

export interface AIProvider {
  /** General-purpose chat completion (non-streaming). */
  chatCompletion(messages: ChatMessage[]): Promise<string>;

  /** Streaming chat completion — yields text chunks as they're generated, for the AI Coach. */
  streamChatCompletion(messages: ChatMessage[]): AsyncIterable<string>;

  /** Generates a structured workout plan from a goal/category/experience level. */
  generateWorkoutPlan(params: WorkoutGenerationParams): Promise<{
    name: string;
    description: string;
    exercises: GeneratedWorkoutExercise[];
  }>;

  /** Analyzes a meal photo (public URL) and returns identified food items + estimated macros. */
  analyzeMealImage(imageUrl: string): Promise<{
    items: Array<{
      name: string;
      estimatedCalories: number;
      estimatedProtein?: number;
      estimatedCarbs?: number;
      estimatedFat?: number;
      confidence: number;
    }>;
  }>;
}
