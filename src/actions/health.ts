"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth/session";
import type { HealthMetricType } from "@prisma/client";

/** Generates (or regenerates) the secret token embedded in the Apple Health webhook URL —
 * regenerating invalidates any previously-configured automation on the user's phone. */
export async function generateAppleHealthTokenAction(): Promise<{ token: string }> {
  const userId = await requireUserId();
  const token = crypto.randomBytes(24).toString("hex");
  await prisma.user.update({ where: { id: userId }, data: { appleHealthToken: token } });
  revalidatePath("/profile");
  return { token };
}

export async function revokeAppleHealthTokenAction(): Promise<void> {
  const userId = await requireUserId();
  await prisma.user.update({ where: { id: userId }, data: { appleHealthToken: null } });
  revalidatePath("/profile");
}

export type LatestHealthMetrics = Partial<Record<HealthMetricType, { value: number; date: Date }>>;

/** Most recent synced value per metric type, for the Progress page summary card. */
export async function getLatestHealthMetrics(): Promise<LatestHealthMetrics> {
  const userId = await requireUserId();
  const metrics = await prisma.healthMetric.findMany({
    where: { userId },
    orderBy: { date: "desc" },
    take: 50,
  });
  const latest: LatestHealthMetrics = {};
  for (const m of metrics) {
    if (!latest[m.type]) latest[m.type] = { value: m.value, date: m.date };
  }
  return latest;
}
