import { z } from "zod";

export const GOALS = ["LOSE_WEIGHT", "BUILD_MUSCLE", "IMPROVE_ENDURANCE", "STAY_ACTIVE"] as const;

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().trim().min(1),
  age: z.coerce.number().int().positive(),
  weightKg: z.coerce.number().positive(),
  heightCm: z.coerce.number().positive(),
  goal: z.enum(GOALS),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1, "Password is required"),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).optional(),
  age: z.coerce.number().int().positive().nullable().optional(),
  weightKg: z.coerce.number().positive().nullable().optional(),
  heightCm: z.coerce.number().positive().nullable().optional(),
  goal: z.enum(GOALS).nullable().optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
