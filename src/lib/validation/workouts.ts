import { z } from "zod";

export const WORKOUT_TYPES = ["GYM", "HOME", "CARDIO"] as const;

export const planSetSchema = z.object({
  targetWeightKg: z.coerce.number().positive().nullable().optional(),
  targetReps: z.coerce.number().int().positive().nullable().optional(),
  targetDurationSeconds: z.coerce.number().int().positive().nullable().optional(),
});

export const planExerciseSchema = z.object({
  exerciseId: z.coerce.number().int().positive(),
  restSeconds: z.coerce.number().int().positive().nullable().optional(),
  sets: z.array(planSetSchema).min(1, "Each exercise needs at least one set"),
});

export const planInputSchema = z.object({
  name: z.string().trim().min(1),
  type: z.enum(WORKOUT_TYPES),
  description: z.string().trim().nullable().optional(),
  exercises: z.array(planExerciseSchema).min(1, "At least one exercise is required"),
});

export const startWorkoutSchema = z.object({
  workoutPlanId: z.coerce.number().int().positive().nullable().optional(),
});

export const updateSetSchema = z.object({
  weightKg: z.coerce.number().positive().nullable().optional(),
  reps: z.coerce.number().int().positive().nullable().optional(),
  durationSeconds: z.coerce.number().int().positive().nullable().optional(),
  completed: z.boolean(),
});

export const finishWorkoutSchema = z.object({
  durationMinutes: z.coerce.number().int().positive().nullable().optional(),
  caloriesBurned: z.coerce.number().int().positive().nullable().optional(),
});

export type PlanSetInput = z.infer<typeof planSetSchema>;
export type PlanInput = z.infer<typeof planInputSchema>;
export type StartWorkoutInput = z.infer<typeof startWorkoutSchema>;
export type UpdateSetInput = z.infer<typeof updateSetSchema>;
export type FinishWorkoutInput = z.infer<typeof finishWorkoutSchema>;
