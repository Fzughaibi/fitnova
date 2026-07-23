import type { FoodDbProvider } from "./provider";
import { createUsdaProvider } from "./usdaProvider";

let cached: FoodDbProvider | null = null;

/** Adding OpenFoodFacts later: new file here + a case, no call-site changes. */
export function getFoodDbProvider(): FoodDbProvider {
  if (!cached) cached = createUsdaProvider();
  return cached;
}

export type { FoodDbProvider, FoodDbResult } from "./provider";
