"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { FoodItem } from "@prisma/client";
import { requireUserId } from "@/lib/auth/session";
import { recommendCalorieGoal } from "@/lib/calories";
import { rateLimit } from "@/lib/ratelimit";
import { getAIProvider } from "@/lib/ai";
import {
  createFoodItemSchema,
  manualFoodItemSchema,
  logFoodSchema,
  MEAL_TYPES,
  type CreateFoodItemInput,
} from "@/lib/validation/food";
import type { ActionState } from "./auth";

const NUTRITION_FIELD_NAMES = [
  "protein",
  "carbs",
  "fat",
  "saturatedFat",
  "polyunsaturatedFat",
  "monounsaturatedFat",
  "transFat",
  "cholesterolMg",
  "sodiumMg",
  "potassiumMg",
  "dietaryFiber",
  "sugars",
  "addedSugars",
  "sugarAlcohols",
  "vitaminAPct",
  "vitaminCPct",
  "calciumPct",
  "ironPct",
  "vitaminDPct",
] as const;

/** Reuses an existing FoodItem by barcode or case-insensitive name instead of creating a
 * duplicate — the food database is shared across all users, so the same product/dish should
 * only ever exist once. */
export async function findOrCreateFoodItem(data: CreateFoodItemInput): Promise<{ item: FoodItem; reused: boolean }> {
  const existing = await prisma.foodItem.findFirst({
    where: data.barcode ? { barcode: data.barcode } : { name: { equals: data.name, mode: "insensitive" } },
  });
  if (existing) return { item: existing, reused: true };
  const item = await prisma.foodItem.create({ data });
  return { item, reused: false };
}

function n(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/** Open Food Facts nutriment values that come in grams get converted to mg for these fields. */
function gramsToMg(v: number | null): number | null {
  return v == null ? null : v * 1000;
}

/** Fetches a product from Open Food Facts (free, no API key) by barcode and maps it to our
 * FoodItem shape. OFF frequently only has per-100g values rather than per-serving — in that
 * case we treat "100g" as the serving, since we need some consistent baseline to store. */
async function fetchFromOpenFoodFacts(barcode: string): Promise<Record<string, unknown> | null> {
  const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json`, {
    headers: { "User-Agent": "FitNova/1.0 (fitness tracking app)" },
  });
  if (!res.ok) return null;

  const data = await res.json();
  if (data?.status !== 1 || !data.product) return null;

  const p = data.product;
  const m: Record<string, unknown> = p.nutriments ?? {};
  const perServing = typeof m["energy-kcal_serving"] === "number";
  const suffix = perServing ? "_serving" : "_100g";
  const calories = n(m[`energy-kcal${suffix}`]);
  if (calories == null) return null;

  return {
    name: typeof p.product_name === "string" && p.product_name.trim() ? p.product_name.trim() : `Barcode ${barcode}`,
    brandName: typeof p.brands === "string" ? p.brands.split(",")[0]?.trim() || null : null,
    barcode,
    caloriesPerServing: Math.round(calories),
    servingSize: perServing ? (typeof p.serving_size === "string" ? p.serving_size.trim() : null) : "100g",
    servingsPerContainer: 1,
    protein: n(m[`proteins${suffix}`]),
    carbs: n(m[`carbohydrates${suffix}`]),
    fat: n(m[`fat${suffix}`]),
    saturatedFat: n(m[`saturated-fat${suffix}`]),
    dietaryFiber: n(m[`fiber${suffix}`]),
    sugars: n(m[`sugars${suffix}`]),
    sodiumMg: gramsToMg(n(m[`sodium${suffix}`])),
    potassiumMg: gramsToMg(n(m[`potassium${suffix}`])),
    cholesterolMg: gramsToMg(n(m[`cholesterol${suffix}`])),
  };
}

export interface BarcodeLookupResult {
  error?: string;
  found?: boolean;
  item?: FoodItem;
  barcode?: string;
}

export async function lookupBarcodeAction(barcode: string): Promise<BarcodeLookupResult> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  const code = barcode.trim();
  if (!code) return { error: "Invalid barcode" };

  const { success } = await rateLimit(`barcode:${userId}`, { limit: 30, windowSeconds: 3600 });
  if (!success) return { error: "Too many scans — try again in a bit." };

  const existing = await prisma.foodItem.findFirst({ where: { barcode: code } });
  if (existing) return { found: true, item: existing };

  const offData = await fetchFromOpenFoodFacts(code).catch(() => null);
  if (!offData) return { found: false, barcode: code };

  const parsed = createFoodItemSchema.safeParse(offData);
  if (!parsed.success) return { found: false, barcode: code };

  const { item } = await findOrCreateFoodItem(parsed.data);
  revalidatePath("/food");
  return { found: true, item };
}

function dayRange(dateStr?: string) {
  const start = dateStr ? new Date(dateStr) : new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function listFoodItems(search?: string) {
  const where = search
    ? {
        OR: [
          { name: { contains: search, mode: "insensitive" as const } },
          { nameAr: { contains: search, mode: "insensitive" as const } },
        ],
      }
    : {};
  return prisma.foodItem.findMany({ where, orderBy: { name: "asc" }, take: 50 });
}

export async function createFoodItemAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState & { reused?: boolean }> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  const raw = Object.fromEntries(formData);
  const nutrition = Object.fromEntries(NUTRITION_FIELD_NAMES.map((f) => [f, raw[f] || null]));
  const parsed = manualFoodItemSchema.safeParse({
    name: raw.name,
    brandName: raw.brandName,
    barcode: raw.barcode || null,
    caloriesPerServing: raw.caloriesPerServing,
    servingSize: raw.servingSize,
    servingsPerContainer: raw.servingsPerContainer,
    ...nutrition,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid food item" };

  const { reused } = await findOrCreateFoodItem(parsed.data);
  revalidatePath("/food");
  return { success: true, reused };
}

export async function logFoodAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  const raw = Object.fromEntries(formData);
  const parsed = logFoodSchema.safeParse({
    foodItemId: raw.foodItemId,
    servings: raw.servings || undefined,
    mealType: raw.mealType,
    date: raw.date || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid food log" };

  await prisma.foodLog.create({
    data: {
      userId,
      foodItemId: parsed.data.foodItemId,
      servings: parsed.data.servings,
      mealType: parsed.data.mealType,
      ...(parsed.data.date ? { date: parsed.data.date } : {}),
    },
  });

  revalidatePath("/");
  revalidatePath("/food");
  return { success: true };
}

export interface MealScanItem {
  name: string;
  estimatedCalories: number;
  estimatedProtein?: number;
  estimatedCarbs?: number;
  estimatedFat?: number;
  confidence: number;
}

export interface MealScanResult {
  error?: string;
  items?: MealScanItem[];
}

/** Analyzes a meal photo via the AI provider — no DB writes, just returns items for the user
 * to review/edit before confirmMealScanAction logs them. */
export async function analyzeMealPhotoAction(imageUrl: string): Promise<MealScanResult> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  // Vision calls cost more than text — tighter cap than the AI Coach's 20/hour.
  const { success } = await rateLimit(`mealscan:${userId}`, { limit: 10, windowSeconds: 3600 });
  if (!success) return { error: "Too many meal scans — try again in a bit." };

  try {
    const result = await getAIProvider().analyzeMealImage(imageUrl);
    return { items: result.items };
  } catch {
    return { error: "Could not analyze the photo. Please try again." };
  }
}

/** Logs the (user-reviewed) items from a meal scan — one FoodLog per item, deduped/created via
 * findOrCreateFoodItem so repeated AI-scanned dishes don't create duplicate FoodItems. */
export async function confirmMealScanAction(
  items: MealScanItem[],
  mealType: (typeof MEAL_TYPES)[number],
  date?: string
): Promise<ActionState> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };
  if (!items.length) return { error: "No items to log" };

  for (const raw of items) {
    const parsed = createFoodItemSchema.safeParse({
      name: raw.name,
      caloriesPerServing: Math.round(raw.estimatedCalories),
      protein: raw.estimatedProtein ?? null,
      carbs: raw.estimatedCarbs ?? null,
      fat: raw.estimatedFat ?? null,
    });
    if (!parsed.success) continue;

    const { item } = await findOrCreateFoodItem(parsed.data);
    await prisma.foodLog.create({
      data: {
        userId,
        foodItemId: item.id,
        servings: 1,
        mealType,
        ...(date ? { date: new Date(date) } : {}),
      },
    });
  }

  revalidatePath("/");
  revalidatePath("/food");
  return { success: true };
}

export async function listFoodLogs(date?: string) {
  const userId = await requireUserId();
  const { start, end } = dayRange(date);
  return prisma.foodLog.findMany({
    where: { userId, date: { gte: start, lt: end } },
    include: { foodItem: true },
    orderBy: { date: "asc" },
  });
}

export async function listRecentFoodLogs() {
  const userId = await requireUserId();
  return prisma.foodLog.findMany({
    where: { userId },
    orderBy: { date: "desc" },
    include: { foodItem: true },
    take: 50,
  });
}

export async function deleteFoodLogAction(id: number): Promise<ActionState> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  const log = await prisma.foodLog.findUnique({ where: { id } });
  if (!log || log.userId !== userId) return { error: "Food log not found" };

  await prisma.foodLog.delete({ where: { id } });
  revalidatePath("/food");
  revalidatePath("/");
  return { success: true };
}

export async function getDailySummary(date?: string) {
  const userId = await requireUserId();
  const { start, end } = dayRange(date);

  const [logs, workoutLogs, cardioLogs, user] = await Promise.all([
    prisma.foodLog.findMany({
      where: { userId, date: { gte: start, lt: end } },
      include: { foodItem: true },
    }),
    prisma.workoutLog.findMany({ where: { userId, date: { gte: start, lt: end } } }),
    prisma.cardioLog.findMany({ where: { userId, date: { gte: start, lt: end } } }),
    prisma.user.findUnique({ where: { id: userId } }),
  ]);

  const totals = logs.reduce(
    (acc, log) => {
      const { foodItem, servings } = log;
      acc.calories += foodItem.caloriesPerServing * servings;
      acc.protein += (foodItem.protein ?? 0) * servings;
      acc.carbs += (foodItem.carbs ?? 0) * servings;
      acc.fat += (foodItem.fat ?? 0) * servings;
      return acc;
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const exerciseCalories =
    workoutLogs.reduce((sum, l) => sum + (l.caloriesBurned ?? 0), 0) +
    cardioLogs.reduce((sum, l) => sum + (l.caloriesBurned ?? 0), 0);

  let goal = null;
  if (user?.weightKg && user?.heightCm && user?.age && user?.goal) {
    goal = recommendCalorieGoal({
      weightKg: user.weightKg,
      heightCm: user.heightCm,
      age: user.age,
      goal: user.goal,
    });
  }

  const roundedCalories = Math.round(totals.calories);
  return {
    totals: {
      calories: roundedCalories,
      protein: Math.round(totals.protein),
      carbs: Math.round(totals.carbs),
      fat: Math.round(totals.fat),
    },
    exerciseCalories,
    goal,
    // MyFitnessPal-style budget: remaining = goal - food consumed + exercise burned.
    remaining: goal ? goal.target - roundedCalories + exerciseCalories : null,
  };
}

export async function getFoodHistory(days = 7) {
  const userId = await requireUserId();
  const clampedDays = Math.min(Math.max(days, 1), 31);

  const end = new Date();
  end.setHours(0, 0, 0, 0);
  end.setDate(end.getDate() + 1);
  const start = new Date(end);
  start.setDate(start.getDate() - clampedDays);

  const [logs, user] = await Promise.all([
    prisma.foodLog.findMany({
      where: { userId, date: { gte: start, lt: end } },
      include: { foodItem: true },
    }),
    prisma.user.findUnique({ where: { id: userId } }),
  ]);

  const buckets: Record<string, { date: string; calories: number; protein: number; carbs: number; fat: number }> = {};
  for (let i = 0; i < clampedDays; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    buckets[toDateKey(d)] = { date: toDateKey(d), calories: 0, protein: 0, carbs: 0, fat: 0 };
  }

  for (const log of logs) {
    const bucket = buckets[toDateKey(new Date(log.date))];
    if (!bucket) continue;
    bucket.calories += log.foodItem.caloriesPerServing * log.servings;
    bucket.protein += (log.foodItem.protein ?? 0) * log.servings;
    bucket.carbs += (log.foodItem.carbs ?? 0) * log.servings;
    bucket.fat += (log.foodItem.fat ?? 0) * log.servings;
  }

  const dayList = Object.values(buckets).map((b) => ({
    date: b.date,
    calories: Math.round(b.calories),
    protein: Math.round(b.protein),
    carbs: Math.round(b.carbs),
    fat: Math.round(b.fat),
  }));

  let goal = null;
  if (user?.weightKg && user?.heightCm && user?.age && user?.goal) {
    goal = recommendCalorieGoal({
      weightKg: user.weightKg,
      heightCm: user.heightCm,
      age: user.age,
      goal: user.goal,
    });
  }

  return { days: dayList, goal };
}
