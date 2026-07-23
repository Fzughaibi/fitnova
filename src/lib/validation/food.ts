import { z } from "zod";

export const MEAL_TYPES = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"] as const;

const optionalNonneg = () => z.coerce.number().nonnegative().nullable().optional();

/** Base shape used wherever a FoodItem gets created programmatically (barcode lookups, AI meal
 * scan) — brand/serving info isn't always available from those sources, so it stays optional
 * here. The manual "add custom food" form uses the stricter `manualFoodItemSchema` below. */
export const createFoodItemSchema = z.object({
  name: z.string().trim().min(1),
  brandName: z.string().trim().nullable().optional(),
  barcode: z.string().trim().nullable().optional(),
  caloriesPerServing: z.coerce.number().int().nonnegative(),
  servingSize: z.string().trim().nullable().optional(),
  servingsPerContainer: z.coerce.number().positive().default(1),
  protein: optionalNonneg(),
  carbs: optionalNonneg(),
  fat: optionalNonneg(),
  saturatedFat: optionalNonneg(),
  polyunsaturatedFat: optionalNonneg(),
  monounsaturatedFat: optionalNonneg(),
  transFat: optionalNonneg(),
  cholesterolMg: optionalNonneg(),
  sodiumMg: optionalNonneg(),
  potassiumMg: optionalNonneg(),
  dietaryFiber: optionalNonneg(),
  sugars: optionalNonneg(),
  addedSugars: optionalNonneg(),
  sugarAlcohols: optionalNonneg(),
  vitaminAPct: optionalNonneg(),
  vitaminCPct: optionalNonneg(),
  calciumPct: optionalNonneg(),
  ironPct: optionalNonneg(),
  vitaminDPct: optionalNonneg(),
});

/** The user-facing "add custom food" form — brand, description, serving size, servings per
 * container, and calories are all required here, matching the MFP-style Create Food screen. */
export const manualFoodItemSchema = createFoodItemSchema.extend({
  brandName: z.string().trim().min(1),
  servingSize: z.string().trim().min(1),
  servingsPerContainer: z.coerce.number().positive(),
});

export const logFoodSchema = z.object({
  foodItemId: z.coerce.number().int().positive(),
  servings: z.coerce.number().positive().default(1),
  mealType: z.enum(MEAL_TYPES),
  date: z.coerce.date().optional(),
});

export const weightLogSchema = z.object({
  weightKg: z.coerce.number().positive(),
  date: z.coerce.date().optional(),
});

export type CreateFoodItemInput = z.infer<typeof createFoodItemSchema>;
export type LogFoodInput = z.infer<typeof logFoodSchema>;
export type WeightLogInput = z.infer<typeof weightLogSchema>;
