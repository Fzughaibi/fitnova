import type { FoodDbProvider, FoodDbResult } from "./provider";

const USDA_BASE_URL = "https://api.nal.usda.gov/fdc/v1";

interface UsdaFoodNutrient {
  nutrientName: string;
  value: number;
}

interface UsdaFood {
  fdcId: number;
  description: string;
  foodNutrients: UsdaFoodNutrient[];
  servingSize?: number;
  servingSizeUnit?: string;
}

function nutrient(food: UsdaFood, name: string): number | null {
  const match = food.foodNutrients.find((n) => n.nutrientName === name);
  return match ? match.value : null;
}

function toResult(food: UsdaFood): FoodDbResult {
  return {
    externalId: String(food.fdcId),
    name: food.description,
    caloriesPerServing: Math.round(nutrient(food, "Energy") ?? 0),
    protein: nutrient(food, "Protein"),
    carbs: nutrient(food, "Carbohydrate, by difference"),
    fat: nutrient(food, "Total lipid (fat)"),
    servingSize: food.servingSize ? `${food.servingSize}${food.servingSizeUnit ?? ""}` : null,
  };
}

export function createUsdaProvider(): FoodDbProvider {
  const apiKey = process.env.USDA_API_KEY;

  return {
    async search(query: string) {
      if (!apiKey) throw new Error("USDA_API_KEY is not set");
      const res = await fetch(
        `${USDA_BASE_URL}/foods/search?api_key=${apiKey}&query=${encodeURIComponent(query)}&pageSize=25`
      );
      if (!res.ok) throw new Error(`USDA search failed: ${res.status}`);
      const data = await res.json();
      return (data.foods as UsdaFood[]).map(toResult);
    },

    async getByBarcode(barcode: string) {
      if (!apiKey) throw new Error("USDA_API_KEY is not set");
      const res = await fetch(
        `${USDA_BASE_URL}/foods/search?api_key=${apiKey}&query=${encodeURIComponent(barcode)}&pageSize=1`
      );
      if (!res.ok) throw new Error(`USDA barcode lookup failed: ${res.status}`);
      const data = await res.json();
      const food = (data.foods as UsdaFood[])[0];
      return food ? toResult(food) : null;
    },
  };
}
