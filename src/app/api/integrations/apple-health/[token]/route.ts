import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/ratelimit";
import { HealthMetricType, Prisma } from "@prisma/client";

/**
 * Webhook for the "Health Auto Export" iOS app's REST API automation. There is no server-side
 * Apple API for HealthKit data — this is how it actually gets from an Apple Watch into FitNova:
 * the app reads HealthKit on-device and POSTs a JSON export here on a schedule.
 *
 * The exact field names in Health Auto Export's payload vary a bit by metric and app version,
 * so parsing below is deliberately defensive (tries several known key spellings) and always
 * keeps the raw per-day entries in HealthMetric.raw — if a mapping guess is wrong, the fix is a
 * parser change + reprocessing `raw`, not asking the user to re-export.
 */

const METRIC_NAME_MAP: Record<string, HealthMetricType> = {
  heart_rate: HealthMetricType.HEART_RATE,
  resting_heart_rate: HealthMetricType.HEART_RATE,
  walking_heart_rate_average: HealthMetricType.HEART_RATE,
  active_energy: HealthMetricType.ACTIVE_CALORIES,
  active_energy_burned: HealthMetricType.ACTIVE_CALORIES,
  basal_energy_burned: HealthMetricType.RESTING_CALORIES,
  resting_energy: HealthMetricType.RESTING_CALORIES,
  sleep_analysis: HealthMetricType.SLEEP_MINUTES,
  step_count: HealthMetricType.STEPS,
  steps: HealthMetricType.STEPS,
};

/** avg: mean across the day's entries (heart rate). sum: add entries up (calories, steps).
 * sumHoursToMinutes: entries are hours of sleep — sum then convert to minutes. */
const AGG_STRATEGY: Record<HealthMetricType, "avg" | "sum" | "sumHoursToMinutes"> = {
  HEART_RATE: "avg",
  ACTIVE_CALORIES: "sum",
  RESTING_CALORIES: "sum",
  STEPS: "sum",
  SLEEP_MINUTES: "sumHoursToMinutes",
};

function normalizeMetricName(name: unknown): string | null {
  if (typeof name !== "string") return null;
  return name.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

/** Health Auto Export dates look like "2024-01-01 08:00:00 +0000" or plain "2024-01-01". */
function dayKey(dateStr: unknown): string | null {
  if (typeof dateStr !== "string") return null;
  const datePart = dateStr.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(datePart) ? datePart : null;
}

function extractValue(entry: Record<string, unknown>): number | null {
  for (const key of ["qty", "Avg", "avg", "asleep", "value", "Sum", "sum"]) {
    const v = entry[key];
    if (typeof v === "number" && Number.isFinite(v)) return v;
  }
  return null;
}

interface Bucket {
  sum: number;
  count: number;
  raw: unknown[];
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!token || token.length < 10) {
    return NextResponse.json({ error: "Invalid sync link" }, { status: 401 });
  }

  const { success } = await rateLimit(`apple-health:${token}`, { limit: 60, windowSeconds: 3600 });
  if (!success) {
    return NextResponse.json({ error: "Too many syncs — try again later." }, { status: 429 });
  }

  const user = await prisma.user.findUnique({ where: { appleHealthToken: token }, select: { id: true } });
  if (!user) {
    return NextResponse.json({ error: "Invalid sync link" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const metrics = body?.data?.metrics;
  if (!Array.isArray(metrics)) {
    return NextResponse.json({ error: "Unrecognized payload" }, { status: 400 });
  }

  const buckets = new Map<string, Bucket>();

  for (const metric of metrics) {
    const type = METRIC_NAME_MAP[normalizeMetricName(metric?.name) ?? ""];
    if (!type || !Array.isArray(metric?.data)) continue;

    for (const entry of metric.data) {
      if (!entry || typeof entry !== "object") continue;
      const day = dayKey((entry as Record<string, unknown>).date);
      const value = extractValue(entry as Record<string, unknown>);
      if (!day || value == null) continue;

      const key = `${type}|${day}`;
      const bucket = buckets.get(key) ?? { sum: 0, count: 0, raw: [] };
      bucket.sum += value;
      bucket.count += 1;
      bucket.raw.push(entry);
      buckets.set(key, bucket);
    }
  }

  for (const [key, bucket] of buckets) {
    const [type, day] = key.split("|") as [HealthMetricType, string];
    const strategy = AGG_STRATEGY[type];
    const value = strategy === "avg" ? bucket.sum / bucket.count : strategy === "sumHoursToMinutes" ? bucket.sum * 60 : bucket.sum;
    const date = new Date(`${day}T00:00:00.000Z`);
    const raw = bucket.raw as Prisma.InputJsonValue;

    await prisma.healthMetric.upsert({
      where: { userId_type_date: { userId: user.id, type, date } },
      update: { value, raw },
      create: { userId: user.id, type, date, value, raw },
    });
  }

  return NextResponse.json({ ok: true, stored: buckets.size });
}
