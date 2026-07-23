"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth/session";
import { logCardioSchema } from "@/lib/validation/cardio";
import type { ActionState } from "./auth";

export async function logCardioAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  const raw = Object.fromEntries(formData);
  const parsed = logCardioSchema.safeParse({
    activityType: raw.activityType,
    durationMinutes: raw.durationMinutes,
    distanceKm: raw.distanceKm || null,
    caloriesBurned: raw.caloriesBurned || null,
    date: raw.date || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid cardio log" };

  await prisma.cardioLog.create({
    data: {
      userId,
      activityType: parsed.data.activityType,
      durationMinutes: parsed.data.durationMinutes,
      distanceKm: parsed.data.distanceKm ?? null,
      caloriesBurned: parsed.data.caloriesBurned ?? null,
      ...(parsed.data.date ? { date: parsed.data.date } : {}),
    },
  });

  revalidatePath("/");
  revalidatePath("/cardio");
  return { success: true };
}

export async function listCardioLogs() {
  const userId = await requireUserId();
  return prisma.cardioLog.findMany({
    where: { userId },
    orderBy: { date: "desc" },
    take: 50,
  });
}
