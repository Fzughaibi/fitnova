import { z } from "zod";

export const logCardioSchema = z.object({
  activityType: z.string().trim().min(1),
  durationMinutes: z.coerce.number().positive(),
  distanceKm: z.coerce.number().positive().nullable().optional(),
  caloriesBurned: z.coerce.number().positive().nullable().optional(),
  date: z.coerce.date().optional(),
});

export type LogCardioInput = z.infer<typeof logCardioSchema>;
