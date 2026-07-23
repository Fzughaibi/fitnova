export const GOAL_OPTIONS = [
  { value: "LOSE_WEIGHT", label: "Lose weight" },
  { value: "BUILD_MUSCLE", label: "Build muscle" },
  { value: "IMPROVE_ENDURANCE", label: "Improve endurance" },
  { value: "STAY_ACTIVE", label: "Stay active" },
] as const;

export const MEAL_TYPES = [
  { value: "BREAKFAST", label: "Breakfast" },
  { value: "LUNCH", label: "Lunch" },
  { value: "DINNER", label: "Dinner" },
  { value: "SNACK", label: "Snack" },
] as const;

export const WORKOUT_TYPES = [
  { value: "GYM", label: "Gym" },
  { value: "HOME", label: "Home" },
  { value: "CARDIO", label: "Cardio" },
] as const;
