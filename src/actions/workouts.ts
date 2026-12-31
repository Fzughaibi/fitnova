"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma, type WorkoutCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUserId, getSessionUserId } from "@/lib/auth/session";
import { writeAuditLog } from "@/lib/audit/log";
import { planInputSchema, updateSetSchema, finishWorkoutSchema } from "@/lib/validation/workouts";
import type { ActionState } from "./auth";

const planInclude = {
  exercises: {
    orderBy: { order: "asc" as const },
    include: { exercise: true, sets: { orderBy: { order: "asc" as const } } },
  },
};

const sessionInclude = {
  workoutPlan: true,
  exercises: {
    orderBy: { order: "asc" as const },
    include: { exercise: true, sets: { orderBy: { order: "asc" as const } } },
  },
};

export async function listPlans(type?: WorkoutCategory, mine = false) {
  const userId = await getSessionUserId();
  const where: Record<string, unknown> = {};
  if (type) where.type = type;

  if (mine) {
    if (!userId) throw new Error("Login required to view your plans");
    where.createdByUserId = userId;
  } else {
    where.OR = [{ createdByUserId: null }, { createdByUserId: userId ?? -1 }];
  }

  const plans = await prisma.workoutPlan.findMany({
    where,
    orderBy: [{ createdByUserId: "asc" }, { name: "asc" }],
    include: planInclude,
  });

  if (!userId || plans.length === 0) {
    return plans.map((p) => ({ ...p, lastUsedAt: null as Date | null }));
  }

  const lastUsed = await prisma.workoutLog.groupBy({
    by: ["workoutPlanId"],
    where: { userId, workoutPlanId: { in: plans.map((p) => p.id) }, completedAt: { not: null } },
    _max: { completedAt: true },
  });
  const lastUsedMap = new Map(lastUsed.map((l) => [l.workoutPlanId, l._max.completedAt ?? null]));

  return plans.map((p) => ({ ...p, lastUsedAt: lastUsedMap.get(p.id) ?? null }));
}

export async function getPlan(id: number) {
  return prisma.workoutPlan.findUnique({ where: { id }, include: planInclude });
}

function parseExercises(formData: FormData) {
  const raw = formData.get("exercisesJson");
  if (typeof raw !== "string") return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function toExerciseCreateInput(exercises: ReturnType<typeof planInputSchema.parse>["exercises"]) {
  return exercises.map((e, i) => ({
    exerciseId: e.exerciseId,
    restSeconds: e.restSeconds ?? null,
    order: i,
    sets: {
      create: e.sets.map((s, j) => ({
        targetWeightKg: s.targetWeightKg ?? null,
        targetReps: s.targetReps ?? null,
        targetDurationSeconds: s.targetDurationSeconds ?? null,
        order: j,
      })),
    },
  }));
}

export async function createPlanAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  const parsed = planInputSchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    description: formData.get("description") || null,
    exercises: parseExercises(formData),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid plan" };

  try {
    const plan = await prisma.workoutPlan.create({
      data: {
        name: parsed.data.name,
        type: parsed.data.type,
        description: parsed.data.description ?? null,
        createdByUserId: userId,
        exercises: { create: toExerciseCreateInput(parsed.data.exercises) },
      },
    });
    await writeAuditLog({ userId, action: "workout_plan_created", metadata: { planId: plan.id } });
    revalidatePath("/workouts");
    return { success: true };
  } catch {
    return { error: "Could not create plan — check that all selected exercises exist" };
  }
}

export async function updatePlanAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  const id = Number(formData.get("id"));
  const existing = await prisma.workoutPlan.findUnique({ where: { id } });
  if (!existing || existing.createdByUserId !== userId) {
    return { error: "Workout plan not found" };
  }

  const parsed = planInputSchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    description: formData.get("description") || null,
    exercises: parseExercises(formData),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid plan" };

  try {
    // WorkoutPlanExercise -> WorkoutPlanSet cascades on delete, so this clears both levels.
    await prisma.workoutPlanExercise.deleteMany({ where: { workoutPlanId: id } });
    await prisma.workoutPlan.update({
      where: { id },
      data: {
        name: parsed.data.name,
        type: parsed.data.type,
        description: parsed.data.description ?? null,
        exercises: { create: toExerciseCreateInput(parsed.data.exercises) },
      },
    });
    await writeAuditLog({ userId, action: "workout_plan_updated", metadata: { planId: id } });
    revalidatePath("/workouts");
    revalidatePath(`/workouts/${id}`);
    return { success: true };
  } catch {
    return { error: "Could not update plan — check that all selected exercises exist" };
  }
}

export async function deletePlanAction(id: number): Promise<ActionState> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  const existing = await prisma.workoutPlan.findUnique({ where: { id } });
  if (!existing || existing.createdByUserId !== userId) {
    return { error: "Workout plan not found" };
  }

  await prisma.workoutPlan.delete({ where: { id } });
  await writeAuditLog({ userId, action: "workout_plan_deleted", metadata: { planId: id } });
  revalidatePath("/workouts");
  return { success: true };
}

export interface DuplicatePlanResult {
  error?: string;
  planId?: number;
}

/** Copies a shared/template plan into the user's own plans so they can freely edit or delete it. */
export async function duplicatePlanAction(planId: number): Promise<DuplicatePlanResult> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  const source = await prisma.workoutPlan.findUnique({ where: { id: planId }, include: planInclude });
  if (!source) return { error: "Workout plan not found" };

  const plan = await prisma.workoutPlan.create({
    data: {
      name: source.name,
      type: source.type,
      description: source.description,
      createdByUserId: userId,
      exercises: {
        create: source.exercises.map((e, i) => ({
          exerciseId: e.exerciseId,
          restSeconds: e.restSeconds,
          order: i,
          sets: {
            create: e.sets.map((s, j) => ({
              targetWeightKg: s.targetWeightKg,
              targetReps: s.targetReps,
              targetDurationSeconds: s.targetDurationSeconds,
              order: j,
            })),
          },
        })),
      },
    },
  });

  await writeAuditLog({ userId, action: "workout_plan_duplicated", metadata: { sourcePlanId: planId, planId: plan.id } });
  revalidatePath("/workouts");
  return { planId: plan.id };
}

type PlanWithExercises = Prisma.WorkoutPlanGetPayload<{ include: typeof planInclude }>;

export interface StartWorkoutResult {
  error?: string;
  workoutLogId?: number;
}

/** Starts a live session (optionally from a template). Client navigates to the returned id. */
export async function startWorkoutAction(workoutPlanId: number | null): Promise<StartWorkoutResult> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  let templateExercises: PlanWithExercises["exercises"] = [];

  if (workoutPlanId) {
    const plan = await prisma.workoutPlan.findUnique({ where: { id: workoutPlanId }, include: planInclude });
    if (!plan) return { error: "Workout plan not found" };
    templateExercises = plan.exercises;
  }

  const log = await prisma.workoutLog.create({
    data: {
      userId,
      workoutPlanId: workoutPlanId ?? null,
      exercises: {
        create: templateExercises.map((pe) => ({
          exerciseId: pe.exerciseId,
          order: pe.order,
          restSeconds: pe.restSeconds,
          sets: {
            create: pe.sets.map((s, i) => ({
              weightKg: s.targetWeightKg,
              reps: s.targetReps,
              durationSeconds: s.targetDurationSeconds,
              order: i,
              completed: false,
            })),
          },
        })),
      },
    },
  });

  await writeAuditLog({ userId, action: "workout_session_started", metadata: { workoutLogId: log.id, workoutPlanId } });
  return { workoutLogId: log.id };
}

/** Fetches an in-progress or finished session, ownership-checked. Null if not found/not yours. */
export async function getActiveSession(workoutLogId: number) {
  const userId = await requireUserId();
  const log = await prisma.workoutLog.findUnique({ where: { id: workoutLogId }, include: sessionInclude });
  if (!log || log.userId !== userId) return null;
  return log;
}

const DEFAULT_ADHOC_REST_SECONDS = 90;

export interface AddExerciseResult {
  error?: string;
  logExercise?: {
    id: number;
    exerciseId: number;
    restSeconds: number | null;
    exercise: { id: number; name: string; muscleGroup: string | null; equipment: string | null };
    sets: Array<{
      id: number;
      order: number;
      weightKg: number | null;
      reps: number | null;
      durationSeconds: number | null;
      completed: boolean;
    }>;
  };
}

/** Adds an exercise mid-session (the "Start an Empty Workout" flow), with one blank starting set. */
export async function addExerciseToSessionAction(workoutLogId: number, exerciseId: number): Promise<AddExerciseResult> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  const log = await prisma.workoutLog.findUnique({ where: { id: workoutLogId } });
  if (!log || log.userId !== userId) return { error: "Session not found" };

  const count = await prisma.workoutLogExercise.count({ where: { workoutLogId } });

  const logExercise = await prisma.workoutLogExercise.create({
    data: {
      workoutLogId,
      exerciseId,
      order: count,
      restSeconds: DEFAULT_ADHOC_REST_SECONDS,
      sets: { create: [{ order: 0, completed: false }] },
    },
    include: { exercise: true, sets: { orderBy: { order: "asc" } } },
  });

  return { logExercise };
}

/** The user's most recent *completed* performance of this exercise, for the "Previous" column. */
export async function getPreviousPerformance(exerciseId: number, excludeWorkoutLogId?: number) {
  const userId = await requireUserId();
  const previous = await prisma.workoutLogExercise.findFirst({
    where: {
      exerciseId,
      workoutLog: {
        userId,
        completedAt: { not: null },
        ...(excludeWorkoutLogId ? { id: { not: excludeWorkoutLogId } } : {}),
      },
    },
    orderBy: { workoutLog: { date: "desc" } },
    include: { sets: { orderBy: { order: "asc" } } },
  });
  return previous?.sets ?? [];
}

export interface SetActionResult {
  error?: string;
  set?: {
    id: number;
    order: number;
    weightKg: number | null;
    reps: number | null;
    durationSeconds: number | null;
    completed: boolean;
  };
}

export async function updateSetAction(
  setId: number,
  input: { weightKg?: number | null; reps?: number | null; durationSeconds?: number | null; completed: boolean }
): Promise<SetActionResult> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  const parsed = updateSetSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid set" };

  const existing = await prisma.workoutLogSet.findUnique({
    where: { id: setId },
    include: { workoutLogExercise: { include: { workoutLog: true } } },
  });
  if (!existing || existing.workoutLogExercise.workoutLog.userId !== userId) {
    return { error: "Set not found" };
  }

  const set = await prisma.workoutLogSet.update({
    where: { id: setId },
    data: {
      weightKg: parsed.data.weightKg ?? null,
      reps: parsed.data.reps ?? null,
      durationSeconds: parsed.data.durationSeconds ?? null,
      completed: parsed.data.completed,
    },
  });

  return { set };
}

/** Appends a new set to an in-progress exercise, duplicating the last set's values. */
export async function addSetAction(workoutLogExerciseId: number): Promise<SetActionResult> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  const exercise = await prisma.workoutLogExercise.findUnique({
    where: { id: workoutLogExerciseId },
    include: { workoutLog: true, sets: { orderBy: { order: "desc" }, take: 1 } },
  });
  if (!exercise || exercise.workoutLog.userId !== userId) return { error: "Exercise not found" };

  const last = exercise.sets[0];
  const set = await prisma.workoutLogSet.create({
    data: {
      workoutLogExerciseId,
      order: last ? last.order + 1 : 0,
      weightKg: last?.weightKg ?? null,
      reps: last?.reps ?? null,
      durationSeconds: last?.durationSeconds ?? null,
      completed: false,
    },
  });

  return { set };
}

/** Removes one set from an in-progress exercise. Refuses to remove the last remaining set. */
export async function removeSetAction(setId: number): Promise<ActionState> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  const set = await prisma.workoutLogSet.findUnique({
    where: { id: setId },
    include: { workoutLogExercise: { include: { workoutLog: true, sets: true } } },
  });
  if (!set || set.workoutLogExercise.workoutLog.userId !== userId) return { error: "Set not found" };
  if (set.workoutLogExercise.sets.length <= 1) return { error: "An exercise needs at least one set" };

  await prisma.workoutLogSet.delete({ where: { id: setId } });
  return { success: true };
}

/** Removes an exercise (and its sets) from an in-progress session entirely. */
export async function removeExerciseFromSessionAction(workoutLogExerciseId: number): Promise<ActionState> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  const exercise = await prisma.workoutLogExercise.findUnique({
    where: { id: workoutLogExerciseId },
    include: { workoutLog: true },
  });
  if (!exercise || exercise.workoutLog.userId !== userId) return { error: "Exercise not found" };

  await prisma.workoutLogExercise.delete({ where: { id: workoutLogExerciseId } });
  return { success: true };
}

/** Abandons an in-progress session entirely (distinct from finishing it) — deletes the whole log. */
export async function deleteSessionAction(workoutLogId: number): Promise<ActionState> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  const log = await prisma.workoutLog.findUnique({ where: { id: workoutLogId } });
  if (!log || log.userId !== userId) return { error: "Session not found" };

  await prisma.workoutLog.delete({ where: { id: workoutLogId } });
  await writeAuditLog({ userId, action: "workout_session_deleted", metadata: { workoutLogId } });
  revalidatePath("/");
  revalidatePath("/workouts");
  return { success: true };
}

export async function finishWorkoutAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  const workoutLogId = Number(formData.get("workoutLogId"));
  const raw = Object.fromEntries(formData);
  const parsed = finishWorkoutSchema.safeParse({
    durationMinutes: raw.durationMinutes || null,
    caloriesBurned: raw.caloriesBurned || null,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid" };

  const log = await prisma.workoutLog.findUnique({ where: { id: workoutLogId } });
  if (!log || log.userId !== userId) return { error: "Session not found" };

  await prisma.workoutLog.update({
    where: { id: workoutLogId },
    data: {
      completedAt: new Date(),
      durationMinutes: parsed.data.durationMinutes ?? null,
      caloriesBurned: parsed.data.caloriesBurned ?? null,
    },
  });

  await writeAuditLog({ userId, action: "workout_session_finished", metadata: { workoutLogId } });
  revalidatePath("/");
  revalidatePath("/workouts");
  redirect("/workouts");
}

/** In-progress sessions (started but not finished), for the "Continue workout" card. */
export async function listActiveSessions() {
  const userId = await getSessionUserId();
  if (!userId) return [];
  return prisma.workoutLog.findMany({
    where: { userId, completedAt: null },
    orderBy: { date: "desc" },
    include: { workoutPlan: true },
    take: 5,
  });
}

export async function listWorkoutLogs() {
  const userId = await requireUserId();
  return prisma.workoutLog.findMany({
    where: { userId, completedAt: { not: null } },
    orderBy: { date: "desc" },
    include: { workoutPlan: true },
    take: 50,
  });
}

const DAY_MS = 24 * 60 * 60 * 1000;

type VolumeSet = { weightKg: number | null; reps: number | null; completed: boolean };

/** Total kg lifted (weight x reps) across completed sets. */
function volumeOf(exercises: Array<{ sets: VolumeSet[] }>): number {
  let total = 0;
  for (const e of exercises) {
    for (const s of e.sets) {
      if (s.completed && s.weightKg && s.reps) total += s.weightKg * s.reps;
    }
  }
  return Math.round(total);
}

export interface WeeklySnapshot {
  workouts: number;
  minutes: number;
  volumeKg: number;
  /** Same numbers for the 7 days before, so the UI can show the change. */
  prev: { workouts: number; minutes: number; volumeKg: number };
  /** Consecutive 7-day windows (counting back from today) with at least one finished workout. */
  streakWeeks: number;
}

/** Rolling last-7-days stats for the workouts home screen. Null for visitors. */
export async function getWeeklySnapshot(): Promise<WeeklySnapshot | null> {
  const userId = await getSessionUserId();
  if (!userId) return null;

  const now = Date.now();
  // Streaks look back up to a year; stats only need the last 14 days of set data.
  const yearAgo = new Date(now - 52 * 7 * DAY_MS);
  const twoWeeksAgo = new Date(now - 14 * DAY_MS);

  const [allDates, recent] = await Promise.all([
    prisma.workoutLog.findMany({
      where: { userId, completedAt: { gte: yearAgo } },
      select: { completedAt: true },
    }),
    prisma.workoutLog.findMany({
      where: { userId, completedAt: { gte: twoWeeksAgo } },
      select: {
        completedAt: true,
        durationMinutes: true,
        exercises: { select: { sets: { select: { weightKg: true, reps: true, completed: true } } } },
      },
    }),
  ]);

  const cur = { workouts: 0, minutes: 0, volumeKg: 0 };
  const prev = { workouts: 0, minutes: 0, volumeKg: 0 };
  for (const log of recent) {
    const age = now - log.completedAt!.getTime();
    const bucket = age < 7 * DAY_MS ? cur : prev;
    bucket.workouts += 1;
    bucket.minutes += log.durationMinutes ?? 0;
    bucket.volumeKg += volumeOf(log.exercises);
  }

  const weeksWithWorkout = new Set(allDates.map((l) => Math.floor((now - l.completedAt!.getTime()) / (7 * DAY_MS))));
  let streakWeeks = 0;
  while (weeksWithWorkout.has(streakWeeks)) streakWeeks++;

  return { ...cur, prev, streakWeeks };
}

/** The user's most recent finished workout, with its exercises, for the home screen feed card. */
export async function getLastWorkout() {
  const userId = await getSessionUserId();
  if (!userId) return null;
  const log = await prisma.workoutLog.findFirst({
    where: { userId, completedAt: { not: null } },
    orderBy: { completedAt: "desc" },
    include: sessionInclude,
  });
  if (!log) return null;
  return { ...log, volumeKg: volumeOf(log.exercises) };
}
