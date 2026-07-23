"use server";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth/session";
import { getDailySummary } from "./food";
import { getLatestWeight, getHabitScore } from "./progress";
import { listWorkoutLogs } from "./workouts";
import { listCardioLogs } from "./cardio";
import type { ChatMessage } from "@/lib/ai";

const SYSTEM_PROMPT =
  "You are FitNova's AI fitness coach: friendly, encouraging, and specific. Give practical " +
  "workout, nutrition, and habit guidance grounded in the user's own logged data below. You " +
  "are not a doctor — for injuries, pain, or medical conditions, tell the user to consult a " +
  "professional instead of diagnosing or prescribing treatment. Keep answers concise.";

function sevenDaysAgo(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - 6);
  return d;
}

/** Profile + a light recent-activity summary, reusing existing queries rather than new ones. */
export async function buildCoachContext(userId: number): Promise<string> {
  const [user, summary, weight, habit, workoutLogs, cardioLogs] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    getDailySummary(),
    getLatestWeight(),
    getHabitScore(7),
    listWorkoutLogs(),
    listCardioLogs(),
  ]);

  if (!user) return SYSTEM_PROMPT;

  const since = sevenDaysAgo();
  const workoutsThisWeek = workoutLogs.filter((l) => new Date(l.date) >= since).length;
  const cardioMinutesThisWeek = cardioLogs
    .filter((l) => new Date(l.date) >= since)
    .reduce((sum, l) => sum + l.durationMinutes, 0);

  const lines = [
    SYSTEM_PROMPT,
    "",
    "User profile:",
    `- Name: ${user.name}`,
    user.goal ? `- Goal: ${user.goal}` : null,
    user.age ? `- Age: ${user.age}` : null,
    user.weightKg ? `- Weight: ${user.weightKg}kg` : null,
    user.heightCm ? `- Height: ${user.heightCm}cm` : null,
    "",
    "Recent activity (last 7 days):",
    `- Workouts logged: ${workoutsThisWeek}`,
    `- Cardio minutes: ${cardioMinutesThisWeek}`,
    `- Habit score: ${habit.score}% (${habit.activeDays}/${habit.days} active days)`,
    `- Today's calories: ${summary.totals.calories}${summary.goal ? ` / ${summary.goal.target} goal` : ""}`,
    weight?.weightKg
      ? `- Latest weight: ${weight.weightKg}kg${weight.deltaKg != null ? ` (${weight.deltaKg > 0 ? "+" : ""}${weight.deltaKg}kg since last log)` : ""}`
      : null,
  ].filter((l): l is string => l != null);

  return lines.join("\n");
}

export async function getCoachHistory() {
  const userId = await requireUserId();
  return prisma.coachMessage.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    take: 100,
  });
}

export async function clearCoachHistoryAction(): Promise<{ error?: string }> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };
  await prisma.coachMessage.deleteMany({ where: { userId } });
  return {};
}

/** Last N messages formatted as ChatMessage[] for the OpenAI call, oldest first. */
export async function getRecentMessagesForContext(userId: number, limit = 20): Promise<ChatMessage[]> {
  const messages = await prisma.coachMessage.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return messages.reverse().map((m) => {
    if (!m.imageUrl) return { role: m.role as "user" | "assistant", content: m.content };
    return {
      role: m.role as "user" | "assistant",
      content: [
        ...(m.content ? [{ type: "text" as const, text: m.content }] : []),
        { type: "image_url" as const, image_url: { url: m.imageUrl } },
      ],
    };
  });
}
