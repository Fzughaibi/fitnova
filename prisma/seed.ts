import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import type { WorkoutCategory } from "@prisma/client";

interface ExerciseSeed {
  name: string;
  category: WorkoutCategory;
  muscleGroup: string;
  equipment: string;
  description: string;
}

const exercises: ExerciseSeed[] = [
  // ---- GYM: Chest ----
  { name: "Barbell Bench Press", category: "GYM", muscleGroup: "Chest", equipment: "Barbell", description: "Lie on a bench, lower the bar to chest, press up." },
  { name: "Incline Barbell Bench Press", category: "GYM", muscleGroup: "Chest", equipment: "Barbell", description: "Bench press on an incline to emphasize upper chest." },
  { name: "Decline Barbell Bench Press", category: "GYM", muscleGroup: "Chest", equipment: "Barbell", description: "Bench press on a decline to emphasize lower chest." },
  { name: "Dumbbell Bench Press", category: "GYM", muscleGroup: "Chest", equipment: "Dumbbell", description: "Press two dumbbells from chest height to full extension." },
  { name: "Incline Dumbbell Bench Press", category: "GYM", muscleGroup: "Chest", equipment: "Dumbbell", description: "Dumbbell press on an incline bench for upper chest." },
  { name: "Dumbbell Fly", category: "GYM", muscleGroup: "Chest", equipment: "Dumbbell", description: "Lying on a bench, sweep dumbbells out and up in an arc." },
  { name: "Cable Fly", category: "GYM", muscleGroup: "Chest", equipment: "Cable Machine", description: "Standing between cable towers, bring handles together in front of chest." },
  { name: "Pec Deck Machine", category: "GYM", muscleGroup: "Chest", equipment: "Machine", description: "Seated machine fly bringing padded arms together in front." },
  { name: "Chest Press Machine", category: "GYM", muscleGroup: "Chest", equipment: "Machine", description: "Seated machine press pushing handles forward from chest." },
  { name: "Weighted Dip", category: "GYM", muscleGroup: "Chest", equipment: "Dip Bars", description: "Lower body between parallel bars leaning forward, press back up." },
  // ---- GYM: Back ----
  { name: "Deadlift", category: "GYM", muscleGroup: "Back", equipment: "Barbell", description: "Hinge at the hips, lift the bar close to the body to standing." },
  { name: "Romanian Deadlift", category: "GYM", muscleGroup: "Back", equipment: "Barbell", description: "Hinge at the hips with a slight knee bend, lower the bar along the legs." },
  { name: "Rack Pull", category: "GYM", muscleGroup: "Back", equipment: "Barbell", description: "Partial deadlift from knee height, focusing on the upper back." },
  { name: "Barbell Row", category: "GYM", muscleGroup: "Back", equipment: "Barbell", description: "Hinge forward, row the bar to the lower chest, control the descent." },
  { name: "Pendlay Row", category: "GYM", muscleGroup: "Back", equipment: "Barbell", description: "Explosive row from a dead stop on the floor each rep." },
  { name: "T-Bar Row", category: "GYM", muscleGroup: "Back", equipment: "Machine", description: "Row a loaded T-bar handle to the chest with a neutral grip." },
  { name: "Dumbbell Row", category: "GYM", muscleGroup: "Back", equipment: "Dumbbell", description: "Row a dumbbell to your hip, one arm at a time." },
  { name: "Chest-Supported Row", category: "GYM", muscleGroup: "Back", equipment: "Machine", description: "Row handles while braced chest-down on an incline pad." },
  { name: "Lat Pulldown", category: "GYM", muscleGroup: "Back", equipment: "Cable Machine", description: "Pull the bar down to chest, control the return." },
  { name: "Close-Grip Lat Pulldown", category: "GYM", muscleGroup: "Back", equipment: "Cable Machine", description: "Lat pulldown with a narrow neutral-grip handle." },
  { name: "Seated Cable Row", category: "GYM", muscleGroup: "Back", equipment: "Cable Machine", description: "Seated row pulling handle to torso, squeezing shoulder blades." },
  { name: "Face Pull", category: "GYM", muscleGroup: "Back", equipment: "Cable Machine", description: "Pull a rope attachment toward the face at eye level, elbows high." },
  { name: "Straight-Arm Pulldown", category: "GYM", muscleGroup: "Back", equipment: "Cable Machine", description: "With straight arms, pull the bar down from overhead to thighs." },
  // ---- GYM: Shoulders ----
  { name: "Overhead Press", category: "GYM", muscleGroup: "Shoulders", equipment: "Barbell", description: "Press the bar overhead from shoulder height." },
  { name: "Seated Dumbbell Press", category: "GYM", muscleGroup: "Shoulders", equipment: "Dumbbell", description: "Seated press of dumbbells from shoulder height to overhead." },
  { name: "Arnold Press", category: "GYM", muscleGroup: "Shoulders", equipment: "Dumbbell", description: "Press dumbbells overhead while rotating palms out." },
  { name: "Lateral Raise", category: "GYM", muscleGroup: "Shoulders", equipment: "Dumbbell", description: "Raise dumbbells out to the sides to shoulder height." },
  { name: "Cable Lateral Raise", category: "GYM", muscleGroup: "Shoulders", equipment: "Cable Machine", description: "Single-arm lateral raise using a low cable pulley." },
  { name: "Front Raise", category: "GYM", muscleGroup: "Shoulders", equipment: "Dumbbell", description: "Raise dumbbells in front of the body to shoulder height." },
  { name: "Rear Delt Fly", category: "GYM", muscleGroup: "Shoulders", equipment: "Dumbbell", description: "Bent-over raise of dumbbells out to the sides, targeting rear delts." },
  { name: "Reverse Pec Deck", category: "GYM", muscleGroup: "Shoulders", equipment: "Machine", description: "Seated machine reverse fly targeting rear delts." },
  { name: "Machine Shoulder Press", category: "GYM", muscleGroup: "Shoulders", equipment: "Machine", description: "Seated machine press pushing handles overhead." },
  { name: "Barbell Shrug", category: "GYM", muscleGroup: "Shoulders", equipment: "Barbell", description: "Elevate the shoulders straight up while holding a loaded bar." },
  { name: "Upright Row", category: "GYM", muscleGroup: "Shoulders", equipment: "Barbell", description: "Pull the bar up along the body to chest height, elbows leading." },
  // ---- GYM: Legs ----
  { name: "Barbell Squat", category: "GYM", muscleGroup: "Legs", equipment: "Barbell", description: "Bar on upper back, squat down keeping chest up, drive back up." },
  { name: "Front Squat", category: "GYM", muscleGroup: "Legs", equipment: "Barbell", description: "Bar racked across the front of the shoulders, squat down and up." },
  { name: "Goblet Squat", category: "GYM", muscleGroup: "Legs", equipment: "Dumbbell", description: "Hold a dumbbell at the chest, squat down keeping torso upright." },
  { name: "Hack Squat", category: "GYM", muscleGroup: "Legs", equipment: "Machine", description: "Machine squat with back supported, pressing the platform up." },
  { name: "Leg Press", category: "GYM", muscleGroup: "Legs", equipment: "Machine", description: "Push the platform away using your legs." },
  { name: "Leg Extension", category: "GYM", muscleGroup: "Legs", equipment: "Machine", description: "Seated machine extension of the knees against resistance." },
  { name: "Seated Leg Curl", category: "GYM", muscleGroup: "Legs", equipment: "Machine", description: "Seated machine curl of the lower leg against resistance." },
  { name: "Lying Leg Curl", category: "GYM", muscleGroup: "Legs", equipment: "Machine", description: "Prone machine curl of the lower leg against resistance." },
  { name: "Walking Lunge", category: "GYM", muscleGroup: "Legs", equipment: "Dumbbell", description: "Step forward into a lunge, alternating legs while walking." },
  { name: "Bulgarian Split Squat", category: "GYM", muscleGroup: "Legs", equipment: "Dumbbell", description: "Rear foot elevated, lower into a single-leg squat." },
  { name: "Hip Thrust", category: "GYM", muscleGroup: "Glutes", equipment: "Barbell", description: "Upper back on a bench, drive hips up with a loaded bar over the hips." },
  { name: "Cable Pull-Through", category: "GYM", muscleGroup: "Glutes", equipment: "Cable Machine", description: "Hinge forward pulling a low cable through the legs, drive hips forward." },
  { name: "Standing Calf Raise", category: "GYM", muscleGroup: "Legs", equipment: "Machine", description: "Raise heels against resistance to work the calves." },
  { name: "Seated Calf Raise", category: "GYM", muscleGroup: "Legs", equipment: "Machine", description: "Seated raise of the heels with weight across the knees." },
  { name: "Hip Abductor Machine", category: "GYM", muscleGroup: "Glutes", equipment: "Machine", description: "Seated machine pressing the legs outward against resistance." },
  { name: "Sumo Deadlift", category: "GYM", muscleGroup: "Legs", equipment: "Barbell", description: "Wide-stance deadlift with hands inside the knees." },
  { name: "Smith Machine Squat", category: "GYM", muscleGroup: "Legs", equipment: "Machine", description: "Guided-bar squat on a Smith machine." },
  { name: "Leg Press Calf Raise", category: "GYM", muscleGroup: "Legs", equipment: "Machine", description: "Press through the toes on a leg press platform to work the calves." },
  // ---- GYM: Arms ----
  { name: "Barbell Curl", category: "GYM", muscleGroup: "Arms", equipment: "Barbell", description: "Curl the barbell up, keeping elbows still." },
  { name: "EZ-Bar Curl", category: "GYM", muscleGroup: "Arms", equipment: "Barbell", description: "Curl an EZ-bar for a more wrist-friendly grip angle." },
  { name: "Dumbbell Curl", category: "GYM", muscleGroup: "Arms", equipment: "Dumbbell", description: "Curl the dumbbells up, keeping elbows still." },
  { name: "Hammer Curl", category: "GYM", muscleGroup: "Arms", equipment: "Dumbbell", description: "Curl dumbbells with a neutral, palms-in grip." },
  { name: "Preacher Curl", category: "GYM", muscleGroup: "Arms", equipment: "Barbell", description: "Curl a bar with arms braced against an angled pad." },
  { name: "Cable Curl", category: "GYM", muscleGroup: "Arms", equipment: "Cable Machine", description: "Curl a bar attachment against constant cable tension." },
  { name: "Concentration Curl", category: "GYM", muscleGroup: "Arms", equipment: "Dumbbell", description: "Seated single-arm curl with elbow braced against the inner thigh." },
  { name: "Tricep Pushdown", category: "GYM", muscleGroup: "Arms", equipment: "Cable Machine", description: "Push a cable bar down, extending the elbows fully." },
  { name: "Rope Tricep Pushdown", category: "GYM", muscleGroup: "Arms", equipment: "Cable Machine", description: "Push a rope attachment down, splitting the ends apart at the bottom." },
  { name: "Skull Crusher", category: "GYM", muscleGroup: "Arms", equipment: "Barbell", description: "Lying down, lower a bar toward the forehead and extend back up." },
  { name: "Overhead Tricep Extension", category: "GYM", muscleGroup: "Arms", equipment: "Dumbbell", description: "Lower a dumbbell behind the head and press back up overhead." },
  { name: "Close-Grip Bench Press", category: "GYM", muscleGroup: "Arms", equipment: "Barbell", description: "Bench press with hands shoulder-width apart to emphasize triceps." },
  { name: "Cable Tricep Kickback", category: "GYM", muscleGroup: "Arms", equipment: "Cable Machine", description: "Hinged forward, extend the arm back against cable resistance." },
  { name: "Barbell Wrist Curl", category: "GYM", muscleGroup: "Arms", equipment: "Barbell", description: "Seated, curl the wrists up with forearms resting on the thighs." },
  // ---- GYM: Core ----
  { name: "Cable Crunch", category: "GYM", muscleGroup: "Core", equipment: "Cable Machine", description: "Kneeling, crunch down against a high cable rope attachment." },
  { name: "Hanging Leg Raise", category: "GYM", muscleGroup: "Core", equipment: "Pull-Up Bar", description: "Hang from a bar and raise the legs to hip height or higher." },
  { name: "Ab Wheel Rollout", category: "GYM", muscleGroup: "Core", equipment: "Ab Wheel", description: "Kneeling, roll a wheel forward and back while bracing the core." },
  { name: "Machine Crunch", category: "GYM", muscleGroup: "Core", equipment: "Machine", description: "Seated machine crunch against adjustable resistance." },
  { name: "Weighted Plank", category: "GYM", muscleGroup: "Core", equipment: "Plate", description: "Hold a forearm plank with weight placed across the back." },
  { name: "Landmine Twist", category: "GYM", muscleGroup: "Core", equipment: "Barbell", description: "Rotate a landmine-anchored bar side to side at arm's length." },
  { name: "Cable Woodchopper", category: "GYM", muscleGroup: "Core", equipment: "Cable Machine", description: "Rotate a high or low cable diagonally across the body." },
  { name: "Incline Cable Fly", category: "GYM", muscleGroup: "Chest", equipment: "Cable Machine", description: "Low-to-high cable fly emphasizing upper chest." },
  // ---- HOME: Chest ----
  { name: "Push-Up", category: "HOME", muscleGroup: "Chest", equipment: "Bodyweight", description: "Lower chest to the floor and push back up." },
  { name: "Wide Push-Up", category: "HOME", muscleGroup: "Chest", equipment: "Bodyweight", description: "Push-up with hands set wider than shoulder-width." },
  { name: "Diamond Push-Up", category: "HOME", muscleGroup: "Arms", equipment: "Bodyweight", description: "Push-up with hands close together under the chest, hitting triceps." },
  { name: "Decline Push-Up", category: "HOME", muscleGroup: "Chest", equipment: "Bodyweight", description: "Push-up with feet elevated on a chair or step." },
  { name: "Incline Push-Up", category: "HOME", muscleGroup: "Chest", equipment: "Bodyweight", description: "Push-up with hands elevated on a bench or step, easier variation." },
  // ---- HOME: Back ----
  { name: "Pull-Up", category: "HOME", muscleGroup: "Back", equipment: "Pull-Up Bar", description: "Hang from a bar and pull the chin above it." },
  { name: "Chin-Up", category: "HOME", muscleGroup: "Back", equipment: "Pull-Up Bar", description: "Underhand-grip pull-up, emphasizing biceps and lats." },
  { name: "Inverted Row", category: "HOME", muscleGroup: "Back", equipment: "Table or Bar", description: "Lying under a sturdy bar or table edge, pull the chest up to it." },
  { name: "Superman", category: "HOME", muscleGroup: "Back", equipment: "Bodyweight", description: "Lying face down, lift arms and legs off the floor simultaneously." },
  { name: "Doorframe Row", category: "HOME", muscleGroup: "Back", equipment: "Bodyweight", description: "Lean back gripping a sturdy doorframe, pull chest toward the frame." },
  // ---- HOME: Shoulders ----
  { name: "Pike Push-Up", category: "HOME", muscleGroup: "Shoulders", equipment: "Bodyweight", description: "Hips high in a pike position, lower the head toward the floor and push up." },
  { name: "Handstand Hold", category: "HOME", muscleGroup: "Shoulders", equipment: "Bodyweight", description: "Hold a wall-supported handstand position, bracing the shoulders." },
  { name: "Arm Circles", category: "HOME", muscleGroup: "Shoulders", equipment: "Bodyweight", description: "Extended arms make controlled circles to warm up and burn out the shoulders." },
  // ---- HOME: Legs ----
  { name: "Bodyweight Squat", category: "HOME", muscleGroup: "Legs", equipment: "Bodyweight", description: "Squat down keeping weight in your heels, stand back up." },
  { name: "Jump Squat", category: "HOME", muscleGroup: "Legs", equipment: "Bodyweight", description: "Explode upward out of a squat into a jump, land softly." },
  { name: "Lunges", category: "HOME", muscleGroup: "Legs", equipment: "Bodyweight", description: "Step forward and lower back knee towards the floor." },
  { name: "Reverse Lunge", category: "HOME", muscleGroup: "Legs", equipment: "Bodyweight", description: "Step backward into a lunge, alternating legs." },
  { name: "Bodyweight Bulgarian Split Squat", category: "HOME", muscleGroup: "Legs", equipment: "Bodyweight", description: "Rear foot elevated on a chair, lower into a single-leg squat." },
  { name: "Wall Sit", category: "HOME", muscleGroup: "Legs", equipment: "Bodyweight", description: "Hold a seated position with back flat against a wall." },
  { name: "Step-Up", category: "HOME", muscleGroup: "Legs", equipment: "Bodyweight", description: "Step up onto a sturdy chair or step, alternating legs." },
  { name: "Calf Raise", category: "HOME", muscleGroup: "Legs", equipment: "Bodyweight", description: "Rise onto the toes and lower back down slowly." },
  { name: "Single-Leg Glute Bridge", category: "HOME", muscleGroup: "Glutes", equipment: "Bodyweight", description: "Glute bridge performed on one leg at a time." },
  { name: "Glute Bridge", category: "HOME", muscleGroup: "Glutes", equipment: "Bodyweight", description: "Lie on back, drive hips up, squeeze glutes." },
  { name: "Curtsy Lunge", category: "HOME", muscleGroup: "Glutes", equipment: "Bodyweight", description: "Step one leg diagonally behind the other into a curtsy-style lunge." },
  // ---- HOME: Arms ----
  { name: "Tricep Dips", category: "HOME", muscleGroup: "Arms", equipment: "Chair", description: "Lower body using arms off the edge of a chair, push back up." },
  { name: "Towel Curl", category: "HOME", muscleGroup: "Arms", equipment: "Towel", description: "Isometric bicep curl pulling against a towel held underfoot." },
  // ---- HOME: Core ----
  { name: "Plank", category: "HOME", muscleGroup: "Core", equipment: "Bodyweight", description: "Hold a straight line from head to heels on forearms." },
  { name: "Side Plank", category: "HOME", muscleGroup: "Core", equipment: "Bodyweight", description: "Hold a straight line balanced on one forearm, facing sideways." },
  { name: "Mountain Climbers", category: "HOME", muscleGroup: "Core", equipment: "Bodyweight", description: "In plank position, drive knees to chest rapidly." },
  { name: "Bicycle Crunch", category: "HOME", muscleGroup: "Core", equipment: "Bodyweight", description: "Alternate elbow to opposite knee in a pedaling crunch motion." },
  { name: "Leg Raise", category: "HOME", muscleGroup: "Core", equipment: "Bodyweight", description: "Lying on back, raise straight legs to vertical and lower slowly." },
  { name: "Russian Twist", category: "HOME", muscleGroup: "Core", equipment: "Bodyweight", description: "Seated, lean back and rotate the torso side to side." },
  { name: "Flutter Kicks", category: "HOME", muscleGroup: "Core", equipment: "Bodyweight", description: "Lying on back, alternate small up-and-down leg kicks." },
  { name: "Hollow Body Hold", category: "HOME", muscleGroup: "Core", equipment: "Bodyweight", description: "Lying on back, lift shoulders and legs off the floor, brace the core." },
  { name: "Bird Dog", category: "HOME", muscleGroup: "Core", equipment: "Bodyweight", description: "On all fours, extend opposite arm and leg, hold, then switch." },
  { name: "Dead Bug", category: "HOME", muscleGroup: "Core", equipment: "Bodyweight", description: "Lying on back, lower opposite arm and leg while keeping the back flat." },
  { name: "Donkey Kicks", category: "HOME", muscleGroup: "Glutes", equipment: "Bodyweight", description: "On all fours, kick one heel up toward the ceiling." },
  { name: "Fire Hydrants", category: "HOME", muscleGroup: "Glutes", equipment: "Bodyweight", description: "On all fours, lift one bent knee out to the side." },
  { name: "Spiderman Push-Up", category: "HOME", muscleGroup: "Chest", equipment: "Bodyweight", description: "Push-up bringing one knee toward the same-side elbow each rep." },
  // ---- CARDIO ----
  { name: "Running", category: "CARDIO", muscleGroup: "Full Body", equipment: "None", description: "Steady-state or interval running." },
  { name: "Cycling", category: "CARDIO", muscleGroup: "Legs", equipment: "Bike", description: "Steady-state or interval cycling." },
  { name: "Jump Rope", category: "CARDIO", muscleGroup: "Full Body", equipment: "Jump Rope", description: "Continuous jumping rope for time." },
  { name: "Rowing Machine", category: "CARDIO", muscleGroup: "Full Body", equipment: "Rowing Machine", description: "Steady-state or interval rowing." },
  { name: "Swimming", category: "CARDIO", muscleGroup: "Full Body", equipment: "Pool", description: "Continuous swimming laps at a steady or interval pace." },
  { name: "Walking", category: "CARDIO", muscleGroup: "Legs", equipment: "None", description: "Brisk walking for time or distance." },
  { name: "Stair Climber", category: "CARDIO", muscleGroup: "Legs", equipment: "Stair Machine", description: "Continuous stepping on a stair-climbing machine." },
  { name: "Elliptical", category: "CARDIO", muscleGroup: "Full Body", equipment: "Elliptical Machine", description: "Low-impact steady-state cardio on an elliptical trainer." },
  { name: "Burpees", category: "CARDIO", muscleGroup: "Full Body", equipment: "Bodyweight", description: "Squat, kick back to a plank, push up, then jump." },
  { name: "High Knees", category: "CARDIO", muscleGroup: "Legs", equipment: "Bodyweight", description: "Run in place driving knees up to hip height." },
  { name: "Jumping Jacks", category: "CARDIO", muscleGroup: "Full Body", equipment: "Bodyweight", description: "Jump while raising arms and spreading legs, then return." },
  { name: "Sprint Intervals", category: "CARDIO", muscleGroup: "Full Body", equipment: "None", description: "Alternate short all-out sprints with recovery walking or jogging." },
  { name: "Shadow Boxing", category: "CARDIO", muscleGroup: "Full Body", equipment: "None", description: "Throw continuous punch combinations against no resistance." },
  { name: "Battle Ropes", category: "CARDIO", muscleGroup: "Full Body", equipment: "Battle Ropes", description: "Alternate slamming heavy ropes in waves for time." },
  { name: "Assault Bike", category: "CARDIO", muscleGroup: "Full Body", equipment: "Assault Bike", description: "High-intensity steady-state or interval cycling on a fan bike." },
  { name: "Kettlebell Swings", category: "CARDIO", muscleGroup: "Full Body", equipment: "Kettlebell", description: "Hinge and swing a kettlebell to chest height using hip drive." },
  { name: "Stair Sprints", category: "CARDIO", muscleGroup: "Legs", equipment: "None", description: "Sprint up a flight of stairs, walk down to recover, repeat." },
  { name: "Heavy Bag Boxing", category: "CARDIO", muscleGroup: "Full Body", equipment: "Heavy Bag", description: "Continuous punch combinations against a heavy bag." },
];

interface PlanSetSeed {
  targetWeightKg?: number;
  targetReps?: number;
  targetDurationSeconds?: number;
}

interface PlanExerciseSeed {
  name: string;
  restSeconds?: number;
  sets: PlanSetSeed[];
}

const plans: Array<{
  name: string;
  type: WorkoutCategory;
  description: string;
  exerciseNames: PlanExerciseSeed[];
}> = [
  {
    name: "Full Body Gym Strength",
    type: "GYM",
    description: "A balanced full-body strength session using gym equipment.",
    exerciseNames: [
      {
        name: "Barbell Squat",
        restSeconds: 150,
        sets: [
          { targetWeightKg: 60, targetReps: 8 },
          { targetWeightKg: 80, targetReps: 8 },
          { targetWeightKg: 80, targetReps: 8 },
          { targetWeightKg: 80, targetReps: 8 },
        ],
      },
      {
        name: "Barbell Bench Press",
        restSeconds: 120,
        sets: [
          { targetWeightKg: 50, targetReps: 12 },
          { targetWeightKg: 60, targetReps: 8 },
          { targetWeightKg: 60, targetReps: 8 },
          { targetWeightKg: 60, targetReps: 8 },
        ],
      },
      {
        name: "Dumbbell Row",
        restSeconds: 90,
        sets: [
          { targetWeightKg: 22, targetReps: 10 },
          { targetWeightKg: 22, targetReps: 10 },
          { targetWeightKg: 22, targetReps: 10 },
        ],
      },
      {
        name: "Overhead Press",
        restSeconds: 90,
        sets: [
          { targetWeightKg: 30, targetReps: 10 },
          { targetWeightKg: 30, targetReps: 10 },
          { targetWeightKg: 30, targetReps: 10 },
        ],
      },
      {
        name: "Barbell Curl",
        restSeconds: 60,
        sets: [
          { targetWeightKg: 20, targetReps: 12 },
          { targetWeightKg: 20, targetReps: 12 },
          { targetWeightKg: 20, targetReps: 12 },
        ],
      },
    ],
  },
  {
    name: "Home Bodyweight Circuit",
    type: "HOME",
    description: "No-equipment full-body circuit you can do anywhere.",
    exerciseNames: [
      {
        name: "Push-Up",
        restSeconds: 60,
        sets: [{ targetReps: 15 }, { targetReps: 15 }, { targetReps: 15 }],
      },
      {
        name: "Bodyweight Squat",
        restSeconds: 60,
        sets: [{ targetReps: 20 }, { targetReps: 20 }, { targetReps: 20 }],
      },
      {
        name: "Lunges",
        restSeconds: 60,
        sets: [{ targetReps: 12 }, { targetReps: 12 }, { targetReps: 12 }],
      },
      {
        name: "Plank",
        restSeconds: 45,
        sets: [{ targetDurationSeconds: 45 }, { targetDurationSeconds: 45 }, { targetDurationSeconds: 45 }],
      },
      {
        name: "Glute Bridge",
        restSeconds: 45,
        sets: [{ targetReps: 15 }, { targetReps: 15 }, { targetReps: 15 }],
      },
    ],
  },
  {
    name: "20-Minute Cardio Blast",
    type: "CARDIO",
    description: "A short, intense cardio session to burn calories fast.",
    exerciseNames: [
      {
        name: "Jump Rope",
        restSeconds: 30,
        sets: [{ targetDurationSeconds: 120 }, { targetDurationSeconds: 120 }, { targetDurationSeconds: 120 }, { targetDurationSeconds: 120 }],
      },
      {
        name: "Mountain Climbers",
        restSeconds: 30,
        sets: [{ targetDurationSeconds: 60 }, { targetDurationSeconds: 60 }, { targetDurationSeconds: 60 }, { targetDurationSeconds: 60 }],
      },
      {
        name: "Running",
        restSeconds: 0,
        sets: [{ targetDurationSeconds: 600 }],
      },
    ],
  },
];

const foods: Array<{
  name: string;
  nameAr: string;
  caloriesPerServing: number;
  protein: number;
  carbs: number;
  fat: number;
  servingSize: string;
}> = [
  { name: "Chicken Breast (cooked)", nameAr: "صدر دجاج (مطبوخ)", caloriesPerServing: 165, protein: 31, carbs: 0, fat: 3.6, servingSize: "100g" },
  { name: "Salmon (cooked)", nameAr: "سلمون (مطبوخ)", caloriesPerServing: 208, protein: 20, carbs: 0, fat: 13, servingSize: "100g" },
  { name: "Egg", nameAr: "بيضة", caloriesPerServing: 78, protein: 6, carbs: 0.6, fat: 5, servingSize: "1 large" },
  { name: "Greek Yogurt (plain)", nameAr: "زبادي يوناني (سادة)", caloriesPerServing: 100, protein: 17, carbs: 6, fat: 0.7, servingSize: "170g" },
  { name: "Whey Protein Powder", nameAr: "بروتين مصل اللبن (بودرة)", caloriesPerServing: 120, protein: 24, carbs: 3, fat: 1.5, servingSize: "1 scoop" },
  { name: "Tofu (firm)", nameAr: "توفو (صلب)", caloriesPerServing: 144, protein: 15, carbs: 3, fat: 9, servingSize: "100g" },
  { name: "Cottage Cheese", nameAr: "جبن قريش", caloriesPerServing: 98, protein: 11, carbs: 3.4, fat: 4.3, servingSize: "100g" },
  { name: "White Rice (cooked)", nameAr: "أرز أبيض (مطبوخ)", caloriesPerServing: 205, protein: 4.3, carbs: 45, fat: 0.4, servingSize: "1 cup" },
  { name: "Brown Rice (cooked)", nameAr: "أرز بني (مطبوخ)", caloriesPerServing: 216, protein: 5, carbs: 45, fat: 1.8, servingSize: "1 cup" },
  { name: "Oatmeal (cooked)", nameAr: "شوفان (مطبوخ)", caloriesPerServing: 158, protein: 6, carbs: 27, fat: 3.2, servingSize: "1 cup" },
  { name: "Whole Wheat Bread", nameAr: "خبز القمح الكامل", caloriesPerServing: 81, protein: 4, carbs: 14, fat: 1.1, servingSize: "1 slice" },
  { name: "Sweet Potato (baked)", nameAr: "بطاطا حلوة (مخبوزة)", caloriesPerServing: 103, protein: 2.3, carbs: 24, fat: 0.2, servingSize: "1 medium" },
  { name: "Pasta (cooked)", nameAr: "معكرونة (مطبوخة)", caloriesPerServing: 221, protein: 8.1, carbs: 43, fat: 1.3, servingSize: "1 cup" },
  { name: "Banana", nameAr: "موزة", caloriesPerServing: 105, protein: 1.3, carbs: 27, fat: 0.4, servingSize: "1 medium" },
  { name: "Apple", nameAr: "تفاحة", caloriesPerServing: 95, protein: 0.5, carbs: 25, fat: 0.3, servingSize: "1 medium" },
  { name: "Avocado", nameAr: "أفوكادو", caloriesPerServing: 240, protein: 3, carbs: 13, fat: 22, servingSize: "1 medium" },
  { name: "Almonds", nameAr: "لوز", caloriesPerServing: 164, protein: 6, carbs: 6, fat: 14, servingSize: "1 oz (23 nuts)" },
  { name: "Peanut Butter", nameAr: "زبدة الفول السوداني", caloriesPerServing: 188, protein: 8, carbs: 6, fat: 16, servingSize: "2 tbsp" },
  { name: "Olive Oil", nameAr: "زيت الزيتون", caloriesPerServing: 119, protein: 0, carbs: 0, fat: 13.5, servingSize: "1 tbsp" },
  { name: "Broccoli (cooked)", nameAr: "بروكلي (مطبوخ)", caloriesPerServing: 55, protein: 3.7, carbs: 11, fat: 0.6, servingSize: "1 cup" },
  { name: "Spinach (raw)", nameAr: "سبانخ (نيئة)", caloriesPerServing: 7, protein: 0.9, carbs: 1.1, fat: 0.1, servingSize: "1 cup" },
  { name: "Mixed Salad with Veggies", nameAr: "سلطة خضار مشكلة", caloriesPerServing: 50, protein: 2, carbs: 10, fat: 0.5, servingSize: "1 bowl" },
  { name: "Milk (2%)", nameAr: "حليب (2%)", caloriesPerServing: 122, protein: 8, carbs: 12, fat: 5, servingSize: "1 cup" },
  { name: "Protein Bar", nameAr: "لوح بروتين", caloriesPerServing: 200, protein: 20, carbs: 22, fat: 7, servingSize: "1 bar" },
  { name: "Pizza Slice (cheese)", nameAr: "شريحة بيتزا (جبن)", caloriesPerServing: 285, protein: 12, carbs: 36, fat: 10, servingSize: "1 slice" },
];

async function main() {
  console.log("Seeding food items...");
  for (const food of foods) {
    const existing = await prisma.foodItem.findFirst({ where: { name: food.name } });
    if (!existing) {
      await prisma.foodItem.create({ data: food });
    } else if (existing.nameAr !== food.nameAr) {
      await prisma.foodItem.update({ where: { id: existing.id }, data: { nameAr: food.nameAr } });
    }
  }

  console.log("Seeding exercises...");
  const created: Record<string, { id: number }> = {};
  for (const ex of exercises) {
    let existing = await prisma.exercise.findFirst({ where: { name: ex.name } });
    if (!existing) {
      existing = await prisma.exercise.create({ data: ex });
    }
    created[ex.name] = existing;
  }

  console.log("Seeding workout plans...");
  for (const plan of plans) {
    const existingPlan = await prisma.workoutPlan.findFirst({ where: { name: plan.name } });
    if (existingPlan) continue;

    const newPlan = await prisma.workoutPlan.create({
      data: {
        name: plan.name,
        type: plan.type,
        description: plan.description,
      },
    });

    let order = 0;
    for (const pe of plan.exerciseNames) {
      const exercise = created[pe.name];
      await prisma.workoutPlanExercise.create({
        data: {
          workoutPlanId: newPlan.id,
          exerciseId: exercise.id,
          order: order++,
          restSeconds: pe.restSeconds ?? null,
          sets: {
            create: pe.sets.map((s, i) => ({
              order: i,
              targetWeightKg: s.targetWeightKg ?? null,
              targetReps: s.targetReps ?? null,
              targetDurationSeconds: s.targetDurationSeconds ?? null,
            })),
          },
        },
      });
    }
  }

  console.log(`Seed complete: ${exercises.length} exercises, ${plans.length} template plans, ${foods.length} foods.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
