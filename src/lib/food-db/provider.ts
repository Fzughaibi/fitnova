/**
 * Provider-agnostic external food-database interface. This build only wires the interface + a
 * USDA FoodData Central implementation behind it — Food Server Actions still read from the
 * local `FoodItem` table only (custom DB, already live). Wiring a provider in as a search
 * fallback, and adding barcode scanning, is future work that needs a USDA_API_KEY. Swapping in
 * OpenFoodFacts later means adding a new file here, not touching call sites.
 */
export interface FoodDbResult {
  externalId: string;
  name: string;
  caloriesPerServing: number;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  servingSize: string | null;
}

export interface FoodDbProvider {
  search(query: string): Promise<FoodDbResult[]>;
  getByBarcode(barcode: string): Promise<FoodDbResult | null>;
}
