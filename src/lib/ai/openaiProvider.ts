import OpenAI from "openai";
import type { AIProvider, ChatMessage, WorkoutGenerationParams } from "./provider";

const MEAL_RECOGNITION_PROMPT =
  "You are a nutrition assistant. Identify each distinct food item visible in the image and " +
  "estimate its calories, protein (g), carbs (g), and fat (g). Respond as JSON: " +
  "{ items: [{ name, estimatedCalories, estimatedProtein, estimatedCarbs, estimatedFat, confidence }] }.";

function buildWorkoutPrompt(params: WorkoutGenerationParams): string {
  return [
    `Goal: ${params.goal}`,
    `Category: ${params.category}`,
    params.experienceLevel ? `Experience level: ${params.experienceLevel}` : null,
    params.availableMinutes ? `Time available: ${params.availableMinutes} minutes` : null,
    "Respond as JSON: { name, description, exercises: [{ name, sets, reps, durationSeconds }] }.",
  ]
    .filter(Boolean)
    .join("\n");
}

export function createOpenAIProvider(): AIProvider {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  return {
    async chatCompletion(messages: ChatMessage[]) {
      const completion = await client.chat.completions.create({
        model: "gpt-5.6-luna",
        messages: messages as OpenAI.Chat.Completions.ChatCompletionMessageParam[],
      });
      return completion.choices[0]?.message?.content ?? "";
    },

    async *streamChatCompletion(messages: ChatMessage[]) {
      const stream = await client.chat.completions.create({
        model: "gpt-5.6-luna",
        messages: messages as OpenAI.Chat.Completions.ChatCompletionMessageParam[],
        stream: true,
      });
      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content;
        if (delta) yield delta;
      }
    },

    async generateWorkoutPlan(params: WorkoutGenerationParams) {
      const completion = await client.chat.completions.create({
        model: "gpt-5.6-luna",
        response_format: { type: "json_object" },
        messages: [{ role: "user", content: buildWorkoutPrompt(params) }],
      });
      return JSON.parse(completion.choices[0]?.message?.content ?? "{}");
    },

    async analyzeMealImage(imageUrl: string) {
      const completion = await client.chat.completions.create({
        model: "gpt-5.6-luna",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: MEAL_RECOGNITION_PROMPT },
              { type: "image_url", image_url: { url: imageUrl } },
            ],
          },
        ],
      });
      return JSON.parse(completion.choices[0]?.message?.content ?? "{\"items\":[]}");
    },
  };
}
