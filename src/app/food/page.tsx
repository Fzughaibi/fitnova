"use client";

import { useEffect, useState } from "react";
import { getDailySummary, listFoodLogs, getFoodHistory, deleteFoodLogAction } from "@/actions/food";
import { MEAL_TYPES } from "@/lib/constants";
import CalorieHistoryChart from "@/components/CalorieHistoryChart";
import CalorieRing from "@/components/CalorieRing";
import AddFoodPanel from "@/components/AddFoodPanel";
import type { FoodItem, FoodLog, MealType } from "@prisma/client";
import { useI18n, interpolate } from "@/components/I18nProvider";
import { foodDisplayName } from "@/lib/foodName";

type FoodLogWithItem = FoodLog & { foodItem: FoodItem };
type Summary = Awaited<ReturnType<typeof getDailySummary>>;
type History = Awaited<ReturnType<typeof getFoodHistory>>;

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function FoodPage() {
  const { dict, locale } = useI18n();
  const [date, setDate] = useState(todayStr());
  const [summary, setSummary] = useState<Summary | null>(null);
  const [logs, setLogs] = useState<FoodLogWithItem[]>([]);
  const [history, setHistory] = useState<History | null>(null);
  const [openMeal, setOpenMeal] = useState<MealType | null>(null);

  function loadDay() {
    Promise.all([getDailySummary(date), listFoodLogs(date), getFoodHistory(7)]).then(([s, l, h]) => {
      setSummary(s);
      setLogs(l as FoodLogWithItem[]);
      setHistory(h);
    });
  }

  useEffect(loadDay, [date]);

  useEffect(() => {
    if (!openMeal) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenMeal(null);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [openMeal]);

  async function handleDelete(id: number) {
    await deleteFoodLogAction(id);
    loadDay();
  }

  const mealLabels = dict.meals as Record<string, string>;
  const logsByMeal = MEAL_TYPES.map((mt) => ({
    ...mt,
    label: mealLabels[mt.value],
    entries: logs.filter((l) => l.mealType === mt.value),
  }));
  const openMealData = logsByMeal.find((mt) => mt.value === openMeal);

  return (
    <div>
      <h1>{dict.food.title}</h1>

      <label>
        {dict.food.date}
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ marginInlineStart: 8 }} />
      </label>

      {!summary || !history ? (
        <p className="page-loading">{dict.common.loading}</p>
      ) : (
        <>
          <div className="card">
            <span className="tag">{dict.food.todaysSummary}</span>
            {summary.goal ? (
              <CalorieRing
                dict={dict}
                goalTarget={summary.goal.target}
                consumed={summary.totals.calories}
                exercise={summary.exerciseCalories}
                remaining={summary.remaining}
              />
            ) : (
              <>
                <h2>{interpolate(dict.food.kcalConsumed, { kcal: summary.totals.calories })}</h2>
                <p>{dict.food.noGoal}</p>
              </>
            )}
            {summary.goal && (
              <p style={{ marginTop: 12 }}>
                <small>{interpolate(dict.food.goalNote, { bmr: summary.goal.bmr })}</small>
              </p>
            )}
            <p>
              {interpolate(dict.food.macros, {
                protein: summary.totals.protein,
                carbs: summary.totals.carbs,
                fat: summary.totals.fat,
              })}
            </p>
          </div>

          <div className="card">
            <span className="tag">{dict.food.last7Days}</span>
            <h3>{dict.food.calorieHistory}</h3>
            <CalorieHistoryChart days={history.days} goalTarget={history.goal?.target ?? null} />
          </div>

          {logsByMeal.map((mt) => (
            <div className="card" key={mt.value}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3>{mt.label}</h3>
                <button
                  type="button"
                  className="meal-add-btn"
                  aria-label={interpolate(dict.food.addToMeal, { meal: mt.label })}
                  title={interpolate(dict.food.addToMeal, { meal: mt.label })}
                  onClick={() => setOpenMeal(openMeal === mt.value ? null : (mt.value as MealType))}
                >
                  +
                </button>
              </div>

              {mt.entries.length === 0 ? (
                <p>{dict.food.nothingLogged}</p>
              ) : (
                mt.entries.map((log) => (
                  <div className="list-row" key={log.id}>
                    <div>
                      <strong>{foodDisplayName(log.foodItem, locale)}</strong>
                      <div>
                        {interpolate(dict.food.servingsDetail, {
                          servings: log.servings,
                          size: log.foodItem.servingSize ?? dict.food.servingFallback,
                        })}
                      </div>
                    </div>
                    <div>
                      {interpolate(dict.food.caloriesLine, {
                        kcal: Math.round(log.foodItem.caloriesPerServing * log.servings),
                      })}
                      <button
                        className="btn-secondary"
                        style={{ marginInlineStart: 12 }}
                        onClick={() => handleDelete(log.id)}
                      >
                        {dict.common.remove}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          ))}

          {openMealData && (
            <div
              className="modal-overlay"
              onClick={(e) => {
                if (e.target === e.currentTarget) setOpenMeal(null);
              }}
            >
              <AddFoodPanel
                mealType={openMealData.value as MealType}
                mealLabel={openMealData.label}
                date={date}
                onAdded={loadDay}
                onClose={() => setOpenMeal(null)}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
