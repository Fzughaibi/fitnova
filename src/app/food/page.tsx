"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getDailySummary, listFoodLogs, getFoodHistory, deleteFoodLogAction } from "@/actions/food";
import { MEAL_TYPES } from "@/lib/constants";
import AddFoodPanel, { type AddFoodMode } from "@/components/AddFoodPanel";
import DayStrip from "@/components/food/DayStrip";
import type { FoodItem, FoodLog, MealType } from "@prisma/client";
import { useI18n, interpolate } from "@/components/I18nProvider";
import { foodDisplayName } from "@/lib/foodName";
import {
  IconBarcode,
  IconBreakfast,
  IconCamera,
  IconChevronDown,
  IconChevronEnd,
  IconClose,
  IconDinner,
  IconDumbbell,
  IconEdit,
  IconFlame,
  IconLunch,
  IconPlus,
  IconScale,
  IconSearch,
  IconSnack,
} from "@/components/food/icons";

type FoodLogWithItem = FoodLog & { foodItem: FoodItem };
type Summary = Awaited<ReturnType<typeof getDailySummary>>;
type History = Awaited<ReturnType<typeof getFoodHistory>>;

const MEAL_ICONS: Record<MealType, typeof IconBreakfast> = {
  BREAKFAST: IconBreakfast,
  LUNCH: IconLunch,
  DINNER: IconDinner,
  SNACK: IconSnack,
};

// Default macro split of the calorie goal (the common 50/30/20 carbs/fat/protein starting point).
const MACRO_SPLIT = { carbs: 0.5, fat: 0.3, protein: 0.2 };

/** Local calendar date as YYYY-MM-DD (toISOString would give the UTC date, which is the wrong
 * day for a few hours every night in Saudi Arabia). */
function localDateStr(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + days);
  return localDateStr(d);
}

function mealForNow(): MealType {
  const h = new Date().getHours();
  if (h < 11) return "BREAKFAST";
  if (h < 16) return "LUNCH";
  if (h < 21) return "DINNER";
  return "SNACK";
}

export default function FoodPage() {
  const { dict, locale } = useI18n();
  const [today] = useState(localDateStr);
  const [date, setDate] = useState(today);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [logs, setLogs] = useState<FoodLogWithItem[]>([]);
  const [history, setHistory] = useState<History | null>(null);
  const [addFor, setAddFor] = useState<{ meal: MealType; mode: AddFoodMode } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const dateInput = useRef<HTMLInputElement>(null);

  function loadDay() {
    Promise.all([getDailySummary(date), listFoodLogs(date), getFoodHistory(7)]).then(([s, l, h]) => {
      setSummary(s);
      setLogs(l as FoodLogWithItem[]);
      setHistory(h);
    });
  }

  useEffect(loadDay, [date]);

  useEffect(() => {
    if (!addFor && !menuOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setAddFor(null);
      setMenuOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    // Stop the diary behind the sheet from scrolling on iOS.
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [addFor, menuOpen]);

  async function handleDelete(id: number) {
    await deleteFoodLogAction(id);
    loadDay();
  }

  function openAdd(mode: AddFoodMode, meal: MealType = mealForNow()) {
    setMenuOpen(false);
    setAddFor({ meal, mode });
  }

  const mealLabels = dict.meals as Record<string, string>;
  const logsByMeal = MEAL_TYPES.map((mt) => {
    const entries = logs.filter((l) => l.mealType === mt.value);
    return {
      value: mt.value as MealType,
      label: mealLabels[mt.value],
      entries,
      kcal: Math.round(entries.reduce((s, l) => s + l.foodItem.caloriesPerServing * l.servings, 0)),
    };
  });

  const dateTitle =
    date === today
      ? dict.food.today
      : date === shiftDate(today, -1)
        ? dict.food.yesterday
        : date === shiftDate(today, 1)
          ? dict.food.tomorrow
          : new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(
              new Date(`${date}T00:00:00Z`)
            );

  const goal = summary?.goal?.target ?? null;
  const budget = goal !== null && summary ? goal + summary.exerciseCalories : null;
  const consumed = summary?.totals.calories ?? 0;
  const remaining = summary?.remaining ?? null;
  const pct = (v: number, of: number | null) => (of ? Math.min(100, Math.round((v / of) * 100)) : 0);

  const macros = summary
    ? [
        { key: "carbs", label: dict.food.macroCarbs, value: summary.totals.carbs, goal: goal ? Math.round((goal * MACRO_SPLIT.carbs) / 4) : null },
        { key: "fat", label: dict.food.macroFat, value: summary.totals.fat, goal: goal ? Math.round((goal * MACRO_SPLIT.fat) / 9) : null },
        { key: "protein", label: dict.food.macroProtein, value: summary.totals.protein, goal: goal ? Math.round((goal * MACRO_SPLIT.protein) / 4) : null },
      ]
    : [];

  return (
    <div className="fd-page">
      <header className="fd-header">
        <button
          type="button"
          className="fd-date-btn"
          onClick={() => {
            const el = dateInput.current;
            if (!el) return;
            if (typeof el.showPicker === "function") el.showPicker();
            else el.focus();
          }}
        >
          <h1>{dateTitle}</h1>
          <IconChevronDown />
        </button>
        <input
          ref={dateInput}
          className="fd-date-input"
          type="date"
          value={date}
          aria-label={dict.food.pickDate}
          onChange={(e) => e.target.value && setDate(e.target.value)}
        />
      </header>

      {history && (
        <DayStrip
          days={history.days}
          goal={history.goal?.target ?? null}
          selected={date}
          today={today}
          onSelect={setDate}
        />
      )}

      {!summary ? (
        <p className="page-loading">{dict.common.loading}</p>
      ) : (
        <>
          <section className="fd-card">
            <p className="fd-card-label">{dict.food.calories}</p>
            <div className="fd-cal-row">
              <p className="fd-cal-main">
                <span className="fd-big">{consumed.toLocaleString(locale)}</span> {dict.food.calUnit}
                {budget !== null && <span className="fd-muted"> / {budget.toLocaleString(locale)}</span>}
              </p>
              {remaining !== null && (
                <p className={`fd-cal-left${remaining < 0 ? " is-over" : ""}`}>
                  <strong>{Math.abs(remaining).toLocaleString(locale)}</strong>{" "}
                  <span className="fd-muted">{remaining < 0 ? dict.food.over : dict.food.left}</span>
                </p>
              )}
            </div>
            <div className="fd-bar" aria-hidden="true">
              <span className={remaining !== null && remaining < 0 ? "is-over" : ""} style={{ width: `${pct(consumed, budget)}%` }} />
            </div>
            {!summary.goal && <p className="fd-note">{dict.food.noGoal}</p>}
            {summary.exerciseCalories > 0 && (
              <p className="fd-note">{interpolate(dict.food.exerciseAdded, { kcal: summary.exerciseCalories })}</p>
            )}
          </section>

          <section className="fd-card fd-macros" title={goal ? dict.food.macroGoalNote : undefined}>
            {macros.map((m) => (
              <div key={m.key} className={`fd-macro fd-macro--${m.key}`}>
                <p className="fd-card-label">{m.label}</p>
                <p>
                  <span className="fd-mid">{m.value}</span> {dict.food.gramUnit}{m.goal !== null && <span className="fd-muted"> / {m.goal}</span>}
                </p>
                <div className="fd-bar fd-bar--thin" aria-hidden="true">
                  <span style={{ width: `${pct(m.value, m.goal)}%` }} />
                </div>
              </div>
            ))}
          </section>

          <div className="fd-section-head">
            <h2>{dict.food.mealsHeading}</h2>
          </div>

          {logsByMeal.map((mt) => {
            const Icon = MEAL_ICONS[mt.value];
            return (
              <section className="fd-card fd-meal" key={mt.value}>
                <div className="fd-meal-head">
                  <Icon className="fd-meal-icon" />
                  <div className="fd-meal-title">
                    <h3>{mt.label}</h3>
                    {mt.kcal > 0 && <span className="fd-muted">{interpolate(dict.food.totalCalories, { kcal: mt.kcal })}</span>}
                  </div>
                  <button
                    type="button"
                    className="fd-pill"
                    aria-label={interpolate(dict.food.addToMeal, { meal: mt.label })}
                    onClick={() => openAdd("search", mt.value)}
                  >
                    {dict.food.log}
                  </button>
                </div>
                {mt.entries.length > 0 && (
                  <ul className="fd-entries">
                    {mt.entries.map((log) => {
                      const name = foodDisplayName(log.foodItem, locale);
                      return (
                        <li key={log.id}>
                          <div className="fd-entry-text">
                            <span className="fd-food-name">{name}</span>
                            <span className="fd-food-sub">
                              {interpolate(dict.food.servingsDetail, {
                                servings: log.servings,
                                size: log.foodItem.servingSize ?? dict.food.servingFallback,
                              })}
                            </span>
                          </div>
                          <span className="fd-entry-kcal">{Math.round(log.foodItem.caloriesPerServing * log.servings)}</span>
                          <button
                            type="button"
                            className="fd-icon-btn fd-icon-btn--sm"
                            aria-label={interpolate(dict.food.removeEntry, { name })}
                            title={interpolate(dict.food.removeEntry, { name })}
                            onClick={() => handleDelete(log.id)}
                          >
                            <IconClose width={16} height={16} />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </>
      )}

      <button
        type="button"
        className="fd-fab"
        aria-label={dict.food.openAddMenu}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(true)}
      >
        <IconPlus width={28} height={28} />
      </button>

      {menuOpen && (
        <div className="fd-backdrop" onClick={(e) => e.target === e.currentTarget && setMenuOpen(false)}>
          <div className="fd-menu" role="dialog" aria-modal="true" aria-label={dict.food.openAddMenu}>
            <div className="fd-menu-grab" aria-hidden="true" />
            <p className="fd-menu-brand">{dict.nav.brand}</p>
            <div className="fd-menu-grid">
              <button type="button" className="fd-menu-tile" onClick={() => openAdd("search")}>
                <span className="fd-badge fd-badge--blue"><IconSearch /></span>
                {dict.food.logFoodTile}
              </button>
              <button type="button" className="fd-menu-tile" onClick={() => openAdd("barcode")}>
                <span className="fd-badge fd-badge--pink"><IconBarcode /></span>
                {dict.food.barcodeScan}
              </button>
              <button type="button" className="fd-menu-tile" onClick={() => openAdd("mealScan")}>
                <span className="fd-badge fd-badge--teal"><IconCamera /></span>
                {dict.food.mealScan}
              </button>
              <button type="button" className="fd-menu-tile" onClick={() => openAdd("custom")}>
                <span className="fd-badge fd-badge--violet"><IconEdit /></span>
                {dict.food.customFoodTile}
              </button>
            </div>
            <div className="fd-menu-list">
              <Link href="/progress">
                <IconScale className="fd-c-green" /> {dict.food.weightLink} <IconChevronEnd className="fd-flip-rtl fd-muted" />
              </Link>
              <Link href="/workouts/cardio">
                <IconFlame className="fd-c-orange" /> {dict.food.exerciseLink} <IconChevronEnd className="fd-flip-rtl fd-muted" />
              </Link>
              <Link href="/workouts">
                <IconDumbbell className="fd-c-accent" /> {dict.food.workoutsLink} <IconChevronEnd className="fd-flip-rtl fd-muted" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {addFor && (
        <div className="fd-backdrop fd-backdrop--sheet" onClick={(e) => e.target === e.currentTarget && setAddFor(null)}>
          <AddFoodPanel
            key={`${addFor.meal}-${addFor.mode}`}
            initialMeal={addFor.meal}
            initialMode={addFor.mode}
            date={date}
            onAdded={loadDay}
            onClose={() => setAddFor(null)}
          />
        </div>
      )}
    </div>
  );
}
