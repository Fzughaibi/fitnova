import type { WorkoutCategory } from "@prisma/client";

const GOAL_TO_PLAN_TYPE: Record<string, WorkoutCategory> = {
  LOSE_WEIGHT: "CARDIO",
  BUILD_MUSCLE: "GYM",
  IMPROVE_ENDURANCE: "CARDIO",
  STAY_ACTIVE: "HOME",
};

const GOAL_LABELS: Record<string, string> = {
  LOSE_WEIGHT: "losing weight",
  BUILD_MUSCLE: "building muscle",
  IMPROVE_ENDURANCE: "improving endurance",
  STAY_ACTIVE: "staying active",
};

export function computeBmi(weightKg: number, heightCm: number): number {
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}

export function bmiCategory(bmi: number): string {
  if (bmi < 18.5) return "underweight";
  if (bmi < 25) return "normal";
  if (bmi < 30) return "overweight";
  return "obese";
}

export function recommendPlanType(goal: string): WorkoutCategory {
  return GOAL_TO_PLAN_TYPE[goal] ?? "HOME";
}

export function buildRecommendationReason(goal: string, bmi: number, category: string): string {
  const goalText = GOAL_LABELS[goal] ?? "getting started";
  return `Based on your goal of ${goalText} and a BMI of ${bmi.toFixed(1)} (${category}), this looked like a great starting point. You're not limited to it though — browse and pick whatever plan fits you best.`;
}
