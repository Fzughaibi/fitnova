"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth/session";
import { recommendCalorieGoal } from "@/lib/calories";
import { weightLogSchema } from "@/lib/validation/food";
import type { ActionState } from "./auth";

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function rangeStart(days: number): { start: Date; end: Date } {
  const end = new Date();
  end.setHours(0, 0, 0, 0);
  end.setDate(end.getDate() + 1);
  const start = new Date(end);
  start.setDate(start.getDate() - days);
  return { start, end };
}

export async function logWeightAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  const raw = Object.fromEntries(formData);
  const parsed = weightLogSchema.safeParse({
    weightKg: raw.weightKg,
    date: raw.date || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid weight entry" };

  await prisma.$transaction([
    prisma.weightLog.create({
      data: {
        userId,
        weightKg: parsed.data.weightKg,
        ...(parsed.data.date ? { date: parsed.data.date } : {}),
      },
    }),
    prisma.user.update({ where: { id: userId }, data: { weightKg: parsed.data.weightKg } }),
  ]);

  revalidatePath("/progress");
  revalidatePath("/profile");
  revalidatePath("/");
  return { success: true };
}

/**
 * Latest weight for the Dashboard weight card, plus the delta vs. the entry before it (if any).
 * Falls back to the profile's current weightKg when there's no WeightLog history yet (e.g. right
 * after registration, before the user has logged a weight entry).
 */
export async function getLatestWeight() {
  const userId = await requireUserId();
  const [lastTwo, user] = await Promise.all([
    prisma.weightLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 2 }),
    prisma.user.findUnique({ where: { id: userId }, select: { weightKg: true } }),
  ]);

  if (lastTwo.length === 0) {
    return user?.weightKg ? { weightKg: user.weightKg, date: null, deltaKg: null } : null;
  }

  const [latest, previous] = lastTwo;
  return {
    weightKg: latest.weightKg,
    date: latest.date.toISOString(),
    deltaKg: previous ? Math.round((latest.weightKg - previous.weightKg) * 10) / 10 : null,
  };
}

/** Weight over time, from WeightLog (distinct from the single current-value snapshot on User). */
export async function getWeightTrend(days = 30) {
  const userId = await requireUserId();
  const { start, end } = rangeStart(days);
  const logs = await prisma.weightLog.findMany({
    where: { userId, date: { gte: start, lt: end } },
    orderBy: { date: "asc" },
  });
  return logs.map((l) => ({ date: toDateKey(new Date(l.date)), weightKg: l.weightKg }));
}

/**
 * Daily workout+cardio minutes as a proxy for "volume". The data model logs planned
 * sets/reps on the WorkoutPlan template, not actual weight/reps performed per session, so a
 * true tonnage-based volume metric isn't available yet — minutes trained is the honest signal
 * we can compute from WorkoutLog/CardioLog today.
 */
export async function getWorkoutVolumeTrend(days = 30) {
  const userId = await requireUserId();
  const { start, end } = rangeStart(days);

  const [workoutLogs, cardioLogs] = await Promise.all([
    prisma.workoutLog.findMany({ where: { userId, date: { gte: start, lt: end }, completedAt: { not: null } } }),
    prisma.cardioLog.findMany({ where: { userId, date: { gte: start, lt: end } } }),
  ]);

  const buckets: Record<string, { date: string; workoutMinutes: number; cardioMinutes: number }> = {};
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    buckets[toDateKey(d)] = { date: toDateKey(d), workoutMinutes: 0, cardioMinutes: 0 };
  }

  for (const log of workoutLogs) {
    const bucket = buckets[toDateKey(new Date(log.date))];
    if (bucket) bucket.workoutMinutes += log.durationMinutes ?? 0;
  }
  for (const log of cardioLogs) {
    const bucket = buckets[toDateKey(new Date(log.date))];
    if (bucket) bucket.cardioMinutes += log.durationMinutes;
  }

  return Object.values(buckets);
}

/**
 * % of days in range hitting a protein target of 1.6g per kg bodyweight (a standard
 * active-adult guideline), or 100g/day if the user hasn't set a weight yet.
 */
export async function getProteinConsistency(days = 30) {
  const userId = await requireUserId();
  const { start, end } = rangeStart(days);

  const [logs, user] = await Promise.all([
    prisma.foodLog.findMany({
      where: { userId, date: { gte: start, lt: end } },
      include: { foodItem: true },
    }),
    prisma.user.findUnique({ where: { id: userId } }),
  ]);

  const targetProteinG = user?.weightKg ? Math.round(user.weightKg * 1.6) : 100;

  const proteinByDay: Record<string, number> = {};
  for (const log of logs) {
    const key = toDateKey(new Date(log.date));
    proteinByDay[key] = (proteinByDay[key] ?? 0) + (log.foodItem.protein ?? 0) * log.servings;
  }

  const daysWithLogs = Object.keys(proteinByDay).length;
  const daysHittingTarget = Object.values(proteinByDay).filter((p) => p >= targetProteinG).length;

  return {
    targetProteinG,
    daysLogged: daysWithLogs,
    daysHittingTarget,
    consistencyPct: daysWithLogs > 0 ? Math.round((daysHittingTarget / daysWithLogs) * 100) : 0,
  };
}

/**
 * Habit score: % of days in range with at least one workout, cardio, or food log.
 * Simple by design — a documented, easily-explained metric rather than a black box.
 */
export async function getHabitScore(days = 30) {
  const userId = await requireUserId();
  const { start, end } = rangeStart(days);

  const [workoutLogs, cardioLogs, foodLogs] = await Promise.all([
    prisma.workoutLog.findMany({
      where: { userId, date: { gte: start, lt: end }, completedAt: { not: null } },
      select: { date: true },
    }),
    prisma.cardioLog.findMany({ where: { userId, date: { gte: start, lt: end } }, select: { date: true } }),
    prisma.foodLog.findMany({ where: { userId, date: { gte: start, lt: end } }, select: { date: true } }),
  ]);

  const activeDays = new Set<string>();
  for (const log of [...workoutLogs, ...cardioLogs, ...foodLogs]) {
    activeDays.add(toDateKey(new Date(log.date)));
  }

  return {
    days,
    activeDays: activeDays.size,
    score: Math.round((activeDays.size / days) * 100),
  };
}

/**
 * Calorie-goal adherence: % of logged days within 10% of the recommended calorie target.
 * Weight-goal completion isn't included — the data model tracks a qualitative goal (enum) and
 * a current weight, not a numeric target weight, so "% of the way to goal" isn't well-defined
 * yet. Adding a target-weight field to User would unblock that as a fast-follow.
 */
export async function getGoalCompletion(days = 30) {
  const userId = await requireUserId();
  const { start, end } = rangeStart(days);

  const [logs, user] = await Promise.all([
    prisma.foodLog.findMany({
      where: { userId, date: { gte: start, lt: end } },
      include: { foodItem: true },
    }),
    prisma.user.findUnique({ where: { id: userId } }),
  ]);

  if (!user?.weightKg || !user?.heightCm || !user?.age || !user?.goal) {
    return { hasGoal: false as const };
  }

  const goal = recommendCalorieGoal({
    weightKg: user.weightKg,
    heightCm: user.heightCm,
    age: user.age,
    goal: user.goal,
  });

  const caloriesByDay: Record<string, number> = {};
  for (const log of logs) {
    const key = toDateKey(new Date(log.date));
    caloriesByDay[key] = (caloriesByDay[key] ?? 0) + log.foodItem.caloriesPerServing * log.servings;
  }

  const loggedDays = Object.values(caloriesByDay);
  const withinTarget = loggedDays.filter((c) => Math.abs(c - goal.target) <= goal.target * 0.1).length;

  return {
    hasGoal: true as const,
    target: goal.target,
    daysLogged: loggedDays.length,
    daysWithinTarget: withinTarget,
    completionPct: loggedDays.length > 0 ? Math.round((withinTarget / loggedDays.length) * 100) : 0,
  };
}

export type ReportPeriod = "week" | "month";

/** Weekly/monthly report: same trend data, bucketed by ISO week or calendar month. */
export async function getReport(period: ReportPeriod, periods = 8) {
  const days = period === "week" ? periods * 7 : periods * 31;
  const { start, end } = rangeStart(days);
  const userId = await requireUserId();

  const [foodLogs, workoutLogs, cardioLogs, weightLogs] = await Promise.all([
    prisma.foodLog.findMany({ where: { userId, date: { gte: start, lt: end } }, include: { foodItem: true } }),
    prisma.workoutLog.findMany({ where: { userId, date: { gte: start, lt: end }, completedAt: { not: null } } }),
    prisma.cardioLog.findMany({ where: { userId, date: { gte: start, lt: end } } }),
    prisma.weightLog.findMany({ where: { userId, date: { gte: start, lt: end } } }),
  ]);

  function bucketKey(date: Date): string {
    if (period === "month") return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const weekNumber = Math.ceil(((date.getTime() - firstDayOfYear.getTime()) / 86400000 + firstDayOfYear.getDay() + 1) / 7);
    return `${date.getFullYear()}-W${String(weekNumber).padStart(2, "0")}`;
  }

  const buckets: Record<
    string,
    { period: string; calories: number; protein: number; workoutMinutes: number; cardioMinutes: number; weightSamples: number[] }
  > = {};

  function bucketFor(date: Date) {
    const key = bucketKey(date);
    if (!buckets[key]) {
      buckets[key] = { period: key, calories: 0, protein: 0, workoutMinutes: 0, cardioMinutes: 0, weightSamples: [] };
    }
    return buckets[key];
  }

  for (const log of foodLogs) {
    const b = bucketFor(new Date(log.date));
    b.calories += log.foodItem.caloriesPerServing * log.servings;
    b.protein += (log.foodItem.protein ?? 0) * log.servings;
  }
  for (const log of workoutLogs) {
    bucketFor(new Date(log.date)).workoutMinutes += log.durationMinutes ?? 0;
  }
  for (const log of cardioLogs) {
    bucketFor(new Date(log.date)).cardioMinutes += log.durationMinutes;
  }
  for (const log of weightLogs) {
    bucketFor(new Date(log.date)).weightSamples.push(log.weightKg);
  }

  return Object.values(buckets)
    .sort((a, b) => a.period.localeCompare(b.period))
    .map((b) => ({
      period: b.period,
      calories: Math.round(b.calories),
      protein: Math.round(b.protein),
      workoutMinutes: b.workoutMinutes,
      cardioMinutes: b.cardioMinutes,
      avgWeightKg: b.weightSamples.length
        ? Math.round((b.weightSamples.reduce((s, w) => s + w, 0) / b.weightSamples.length) * 10) / 10
        : null,
    }));
}
