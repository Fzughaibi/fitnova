const ACTIVITY_FACTOR = 1.55; // moderate activity, since we don't track a separate activity level yet

const GOAL_ADJUSTMENT: Record<string, number> = {
  LOSE_WEIGHT: -500,
  BUILD_MUSCLE: 300,
  IMPROVE_ENDURANCE: 100,
  STAY_ACTIVE: 0,
};

export function computeBmr(weightKg: number, heightCm: number, age: number): number {
  // Mifflin-St Jeor, gender-neutral (average of the male +5 / female -161 constants)
  return 10 * weightKg + 6.25 * heightCm - 5 * age - 78;
}

export interface CalorieGoalInput {
  weightKg: number;
  heightCm: number;
  age: number;
  goal: string;
}

export function recommendCalorieGoal({ weightKg, heightCm, age, goal }: CalorieGoalInput) {
  const bmr = computeBmr(weightKg, heightCm, age);
  const tdee = bmr * ACTIVITY_FACTOR;
  const target = Math.round(tdee + (GOAL_ADJUSTMENT[goal] ?? 0));
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), target };
}
