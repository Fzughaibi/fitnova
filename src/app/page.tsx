import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { listWorkoutLogs } from "@/actions/workouts";
import { listCardioLogs } from "@/actions/cardio";
import { getDailySummary, getFoodHistory, listRecentFoodLogs } from "@/actions/food";
import { getLatestWeight } from "@/actions/progress";
import CalorieHistoryChart from "@/components/CalorieHistoryChart";
import CalorieRing from "@/components/CalorieRing";
import DashboardActivityTabs, { type ActivityItem } from "@/components/DashboardActivityTabs";
import { getLocale } from "@/i18n/getLocale";
import { getDictionary } from "@/i18n/getDictionary";
import { interpolate } from "@/i18n/interpolate";
import { foodDisplayName } from "@/lib/foodName";

function dateKeyLocal(dateInput: string | Date): string {
  const d = new Date(dateInput);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function computeStreak(activeDates: Set<string>): number {
  let streak = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  if (!activeDates.has(dateKeyLocal(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (activeDates.has(dateKeyLocal(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export default async function DashboardPage() {
  const user = await requireUser();
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const mealLabels = dict.meals as Record<string, string>;

  const [workoutLogs, cardioLogs, foodSummary, foodHistory, foodLogs, latestWeight] = await Promise.all([
    listWorkoutLogs(),
    listCardioLogs(),
    getDailySummary(),
    getFoodHistory(7),
    listRecentFoodLogs(),
    getLatestWeight(),
  ]);

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setHours(0, 0, 0, 0);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  const thisWeekWorkouts = workoutLogs.filter((l) => new Date(l.date) >= sevenDaysAgo).length;
  const thisWeekCardioLogs = cardioLogs.filter((l) => new Date(l.date) >= sevenDaysAgo);
  const thisWeekCardioMinutes = thisWeekCardioLogs.reduce((sum, l) => sum + (l.durationMinutes ?? 0), 0);

  const activeDates = new Set(
    [...workoutLogs, ...cardioLogs].map((l) => dateKeyLocal(l.date))
  );
  const streak = computeStreak(activeDates);

  const workoutActivity: ActivityItem[] = [
    ...workoutLogs.map((l) => ({
      kind: dict.dashboard.workoutKind,
      label: l.workoutPlan?.name ?? dict.dashboard.customWorkout,
      date: l.date.toISOString(),
      detail: l.durationMinutes ? interpolate(dict.dashboard.minutesShort, { min: l.durationMinutes }) : "",
    })),
    ...cardioLogs.map((l) => ({
      kind: dict.dashboard.cardioKind,
      label: l.activityType,
      date: l.date.toISOString(),
      detail: l.distanceKm
        ? interpolate(dict.dashboard.cardioDetailWithDistance, { min: l.durationMinutes, km: l.distanceKm })
        : interpolate(dict.dashboard.minutesShort, { min: l.durationMinutes }),
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 8);

  const foodActivity: ActivityItem[] = foodLogs
    .map((l) => ({
      kind: mealLabels[l.mealType] ?? l.mealType,
      label: foodDisplayName(l.foodItem, locale),
      date: l.date.toISOString(),
      detail: interpolate(dict.dashboard.foodDetail, {
        servings: l.servings,
        size: l.foodItem.servingSize ?? dict.dashboard.servingFallback,
        kcal: Math.round(l.foodItem.caloriesPerServing * l.servings),
      }),
    }))
    .slice(0, 8);

  return (
    <div>
      <h1>{interpolate(dict.dashboard.welcomeBack, { name: user.name })}</h1>

      {foodSummary.goal && (
        <div className="card">
          <span className="tag">{dict.food.todaysSummary}</span>
          <CalorieRing
            dict={dict}
            goalTarget={foodSummary.goal.target}
            consumed={foodSummary.totals.calories}
            exercise={foodSummary.exerciseCalories}
            remaining={foodSummary.remaining}
          />
        </div>
      )}

      <div className="stat-row">
        <div className="stat-tile">
          <div className="stat-label">{dict.dashboard.workoutsThisWeek}</div>
          <div className="stat-value">{thisWeekWorkouts}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">{dict.dashboard.cardioMinutesThisWeek}</div>
          <div className="stat-value">{thisWeekCardioMinutes}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">{dict.dashboard.dayStreak}</div>
          <div className="stat-value">{streak}</div>
        </div>
        <Link href="/progress" className="stat-tile" style={{ display: "block" }}>
          <div className="stat-label">{dict.progress.weightTag}</div>
          {latestWeight?.date ? (
            <>
              <div className="stat-value">{interpolate(dict.dashboard.weightValue, { weight: latestWeight.weightKg })}</div>
              <div className="stat-label">
                {latestWeight.deltaKg == null
                  ? dict.dashboard.weightFirstEntry
                  : latestWeight.deltaKg === 0
                    ? dict.dashboard.weightNoChange
                    : interpolate(dict.dashboard.weightChange, {
                        delta: latestWeight.deltaKg > 0 ? `+${latestWeight.deltaKg}` : latestWeight.deltaKg,
                      })}
              </div>
            </>
          ) : (
            <>
              {latestWeight && (
                <div className="stat-value">{interpolate(dict.dashboard.weightValue, { weight: latestWeight.weightKg })}</div>
              )}
              <div className="stat-label" style={{ marginTop: latestWeight ? 0 : 8 }}>
                {dict.dashboard.weightNoData}
              </div>
            </>
          )}
        </Link>
      </div>

      <div className="card-grid" style={{ marginBottom: 24 }}>
        <Link href="/workouts" className="card">
          <span className="tag">{dict.nav.workouts}</span>
          <h3>{dict.dashboard.browseWorkouts}</h3>
        </Link>
        <Link href="/workouts/cardio" className="card">
          <span className="tag">{dict.nav.cardio}</span>
          <h3>{dict.dashboard.logCardio}</h3>
        </Link>
        <Link href="/food" className="card">
          <span className="tag">{dict.nav.food}</span>
          <h3>
            {foodSummary.goal
              ? interpolate(dict.dashboard.kcalTodayWithGoal, {
                  kcal: foodSummary.totals.calories,
                  goal: foodSummary.goal.target,
                })
              : interpolate(dict.dashboard.kcalToday, { kcal: foodSummary.totals.calories })}
          </h3>
        </Link>
        <Link href="/progress" className="card">
          <span className="tag">{dict.nav.progress}</span>
          <h3>{dict.dashboard.viewProgress}</h3>
        </Link>
        <Link href="/profile" className="card">
          <span className="tag">{dict.nav.profile}</span>
          <h3>{dict.dashboard.updateProfile}</h3>
        </Link>
      </div>

      {foodHistory.days.length > 0 && (
        <div className="card">
          <span className="tag">{dict.dashboard.last7Days}</span>
          <h3>{dict.dashboard.calorieHistory}</h3>
          <CalorieHistoryChart days={foodHistory.days} goalTarget={foodHistory.goal?.target ?? null} />
        </div>
      )}

      <h2>{dict.dashboard.recentActivity}</h2>
      <DashboardActivityTabs workoutActivity={workoutActivity} foodActivity={foodActivity} />
    </div>
  );
}
