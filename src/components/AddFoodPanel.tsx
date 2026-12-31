"use client";

import { useEffect, useMemo, useState } from "react";
import {
  listFoodItems,
  listRecentFoodLogs,
  logFoodAction,
  createFoodItemAction,
  lookupBarcodeAction,
} from "@/actions/food";
import type { ActionState } from "@/actions/auth";
import type { FoodItem, FoodLog, MealType } from "@prisma/client";
import { MEAL_TYPES } from "@/lib/constants";
import { useI18n, interpolate } from "./I18nProvider";
import { foodDisplayName } from "@/lib/foodName";
import BarcodeScanner from "./BarcodeScanner";
import MealScanFlow from "./MealScanFlow";
import { IconBarcode, IconCamera, IconCheck, IconClose, IconEdit, IconPlus, IconSearch } from "./food/icons";

const initialState: ActionState = {};

export type AddFoodMode = "search" | "barcode" | "mealScan" | "custom";

type RecentLog = FoodLog & { foodItem: FoodItem };

/** Full-screen "log food" sheet: meal picker, search, quick actions (barcode / AI meal scan /
 * custom food) and a one-tap "recently logged" list — modeled on the add-food flow of the
 * big calorie-tracking apps. */
export default function AddFoodPanel({
  initialMeal,
  date,
  initialMode = "search",
  onAdded,
  onClose,
}: {
  initialMeal: MealType;
  date: string;
  initialMode?: AddFoodMode;
  onAdded: () => void;
  onClose: () => void;
}) {
  const { dict, locale } = useI18n();
  const mealLabels = dict.meals as Record<string, string>;

  const [meal, setMeal] = useState<MealType>(initialMeal);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<FoodItem[] | null>(null);
  const [recent, setRecent] = useState<RecentLog[] | null>(null);

  const [selected, setSelected] = useState<FoodItem | null>(null);
  const [servings, setServings] = useState("1");

  const [showCustomForm, setShowCustomForm] = useState(initialMode === "custom");
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(initialMode === "barcode");
  const [showMealScan, setShowMealScan] = useState(initialMode === "mealScan");
  const [pendingBarcode, setPendingBarcode] = useState("");
  const [status, setStatus] = useState("");

  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [justAdded, setJustAdded] = useState<Set<number>>(new Set());
  const [toast, setToast] = useState("");

  const [customState, setCustomState] = useState<ActionState & { reused?: boolean }>({});
  const [customPending, setCustomPending] = useState(false);

  useEffect(() => {
    listRecentFoodLogs().then((l) => setRecent(l as RecentLog[]));
  }, []);

  useEffect(() => {
    const handle = setTimeout(() => {
      listFoodItems(searchTerm.trim()).then(setSearchResults);
    }, 250);
    return () => clearTimeout(handle);
  }, [searchTerm]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  // One row per food, most recent first, remembering the serving count used last time.
  const recentFoods = useMemo(() => {
    if (!recent) return null;
    const seen = new Set<number>();
    const out: { item: FoodItem; servings: number }[] = [];
    for (const log of recent) {
      if (seen.has(log.foodItemId)) continue;
      seen.add(log.foodItemId);
      out.push({ item: log.foodItem, servings: log.servings });
    }
    return out.slice(0, 20);
  }, [recent]);

  async function logFood(item: FoodItem, count: number) {
    setPending(true);
    setError("");
    const fd = new FormData();
    fd.set("date", date);
    fd.set("mealType", meal);
    fd.set("foodItemId", String(item.id));
    fd.set("servings", String(count));
    const result = await logFoodAction(initialState, fd);
    setPending(false);
    if (result.error) {
      setError(result.error);
      return false;
    }
    setJustAdded((prev) => new Set(prev).add(item.id));
    setToast(interpolate(dict.food.addedToMeal, { meal: mealLabels[meal] }));
    onAdded();
    return true;
  }

  async function handleSelectedSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    const count = Number(servings);
    if (!(count > 0)) return;
    if (await logFood(selected, count)) {
      setSelected(null);
      setServings("1");
    }
  }

  async function handleCustomSubmit(formData: FormData) {
    setCustomPending(true);
    const result = await createFoodItemAction(initialState, formData);
    setCustomPending(false);
    setCustomState(result);
    if (!result.error) {
      setShowCustomForm(false);
      setPendingBarcode("");
      setStatus("");
      listFoodItems(searchTerm.trim()).then(setSearchResults);
    }
  }

  async function handleBarcodeDetected(code: string) {
    setShowBarcodeScanner(false);
    setStatus(dict.food.lookingUp);
    const result = await lookupBarcodeAction(code);
    if (result.error) {
      setStatus(result.error);
      return;
    }
    if (result.found && result.item) {
      setSelected(result.item);
      setServings("1");
      setStatus("");
    } else {
      setPendingBarcode(result.barcode ?? code);
      setShowCustomForm(true);
      setStatus(dict.food.barcodeNotFound);
    }
  }

  const searching = searchTerm.trim().length > 0;
  const servingText = (item: FoodItem) => item.servingSize ?? dict.food.servingFallback;
  const count = Number(servings) > 0 ? Number(servings) : 0;

  function renderRow(item: FoodItem, quickServings: number) {
    const added = justAdded.has(item.id);
    const name = foodDisplayName(item, locale);
    return (
      <li className="fd-food-row" key={item.id}>
        <button
          type="button"
          className="fd-food-main"
          onClick={() => {
            setSelected(item);
            setServings(String(quickServings));
          }}
        >
          <span className="fd-food-name">{name}</span>
          <span className="fd-food-sub">
            {interpolate(dict.food.calAndServing, {
              kcal: Math.round(item.caloriesPerServing * quickServings),
              size: quickServings === 1 ? servingText(item) : `${quickServings} × ${servingText(item)}`,
            })}
            {item.brandName ? `, ${item.brandName}` : ""}
          </span>
        </button>
        <button
          type="button"
          className={`fd-round-btn${added ? " is-done" : ""}`}
          aria-label={interpolate(dict.food.quickAddFood, { name })}
          title={interpolate(dict.food.quickAddFood, { name })}
          disabled={pending}
          onClick={() => logFood(item, quickServings)}
        >
          {added ? <IconCheck /> : <IconPlus />}
        </button>
      </li>
    );
  }

  return (
    <div className="fd-sheet" role="dialog" aria-modal="true" aria-label={dict.food.logFood}>
      <header className="fd-sheet-head">
        <button type="button" className="fd-icon-btn" aria-label={dict.food.closeMenu} onClick={onClose}>
          <IconClose />
        </button>
        <label className="fd-meal-select">
          <span className="visually-hidden">{dict.food.mealSelect}</span>
          <select value={meal} onChange={(e) => setMeal(e.target.value as MealType)}>
            {MEAL_TYPES.map((m) => (
              <option key={m.value} value={m.value}>
                {mealLabels[m.value]}
              </option>
            ))}
          </select>
        </label>
        <span className="fd-icon-btn-spacer" />
      </header>

      <div className="fd-search">
        <IconSearch className="fd-search-icon" />
        <input
          type="search"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setSelected(null);
          }}
          placeholder={dict.food.searchFoodsPlaceholder}
          aria-label={dict.food.searchFood}
        />
        {searchTerm && (
          <button
            type="button"
            className="fd-search-clear"
            aria-label={dict.food.clearSearch}
            onClick={() => setSearchTerm("")}
          >
            <IconClose width={18} height={18} />
          </button>
        )}
      </div>

      <div className="fd-tiles">
        <button type="button" className="fd-tile" onClick={() => setShowBarcodeScanner(true)}>
          <IconBarcode width={26} height={26} />
          <span>{dict.food.barcodeScan}</span>
        </button>
        <button type="button" className="fd-tile" onClick={() => setShowMealScan((v) => !v)}>
          <IconCamera width={26} height={26} />
          <span>{dict.food.mealScan}</span>
        </button>
        <button type="button" className="fd-tile" onClick={() => setShowCustomForm((v) => !v)}>
          <IconEdit width={26} height={26} />
          <span>{dict.food.customFoodTile}</span>
        </button>
      </div>

      {status && <p className="fd-status">{status}</p>}
      {error && <p className="error">{error}</p>}

      {showBarcodeScanner && (
        <BarcodeScanner onDetected={handleBarcodeDetected} onClose={() => setShowBarcodeScanner(false)} />
      )}

      {showMealScan && (
        <MealScanFlow
          mealType={meal}
          date={date}
          onLogged={() => {
            setShowMealScan(false);
            setToast(interpolate(dict.food.addedToMeal, { meal: mealLabels[meal] }));
            onAdded();
          }}
          onClose={() => setShowMealScan(false)}
        />
      )}

      {showCustomForm && (
        <form className="fd-custom form" action={handleCustomSubmit}>
          <div className="fd-section-head">
            <h3>{dict.food.addCustom}</h3>
            <button type="button" className="fd-icon-btn" aria-label={dict.common.cancel} onClick={() => setShowCustomForm(false)}>
              <IconClose />
            </button>
          </div>
          <input type="hidden" name="barcode" value={pendingBarcode} />
          <label>
            {dict.food.brandName}
            <input type="text" name="brandName" required />
          </label>
          <label>
            {dict.food.foodName}
            <input type="text" name="name" required />
          </label>
          <div className="fd-form-grid">
            <label>
              {dict.food.servingSize}
              <input type="text" name="servingSize" placeholder={dict.food.servingSizePlaceholder} required />
            </label>
            <label>
              {dict.food.servingsPerContainer}
              <input type="number" name="servingsPerContainer" min="0.01" step="0.01" defaultValue="1" required />
            </label>
            <label>
              {dict.food.caloriesPerServing}
              <input type="number" name="caloriesPerServing" min="0" required />
            </label>
            <label>
              {dict.food.protein}
              <input type="number" name="protein" step="0.1" min="0" />
            </label>
            <label>
              {dict.food.carbs}
              <input type="number" name="carbs" step="0.1" min="0" />
            </label>
            <label>
              {dict.food.fat}
              <input type="number" name="fat" step="0.1" min="0" />
            </label>
          </div>
          <details className="fd-more">
            <summary>{dict.food.moreNutrition}</summary>
            <div className="fd-form-grid">
              {(
                [
                  ["saturatedFat", dict.food.saturatedFat, "0.1"],
                  ["polyunsaturatedFat", dict.food.polyunsaturatedFat, "0.1"],
                  ["monounsaturatedFat", dict.food.monounsaturatedFat, "0.1"],
                  ["transFat", dict.food.transFat, "0.1"],
                  ["cholesterolMg", dict.food.cholesterol, "1"],
                  ["sodiumMg", dict.food.sodium, "1"],
                  ["potassiumMg", dict.food.potassium, "1"],
                  ["dietaryFiber", dict.food.dietaryFiber, "0.1"],
                  ["sugars", dict.food.sugars, "0.1"],
                  ["addedSugars", dict.food.addedSugars, "0.1"],
                  ["sugarAlcohols", dict.food.sugarAlcohols, "0.1"],
                  ["vitaminAPct", dict.food.vitaminA, "1"],
                  ["vitaminCPct", dict.food.vitaminC, "1"],
                  ["calciumPct", dict.food.calcium, "1"],
                  ["ironPct", dict.food.iron, "1"],
                  ["vitaminDPct", dict.food.vitaminD, "1"],
                ] as const
              ).map(([name, label, step]) => (
                <label key={name}>
                  {label}
                  <input type="number" name={name} step={step} min="0" />
                </label>
              ))}
            </div>
          </details>
          {customState.error && <p className="error">{customState.error}</p>}
          {customState.success && customState.reused && <p className="fd-status">{dict.food.alreadyExists}</p>}
          <button type="submit" className="fd-primary" disabled={customPending}>
            {customPending ? dict.common.saving : dict.food.saveCustomFood}
          </button>
        </form>
      )}

      {selected ? (
        <form className="fd-serving" onSubmit={handleSelectedSubmit}>
          <button type="button" className="fd-link-btn" onClick={() => setSelected(null)}>
            ‹ {dict.food.backToList}
          </button>
          <h3>{foodDisplayName(selected, locale)}</h3>
          {selected.brandName && <p className="fd-food-sub">{selected.brandName}</p>}
          <div className="fd-serving-total">
            <span className="fd-big">{Math.round(selected.caloriesPerServing * count)}</span>
            <span className="fd-muted">{dict.food.calUnit}</span>
          </div>
          <p className="fd-food-sub">
            {interpolate(dict.food.macroLine, {
              carbs: Math.round((selected.carbs ?? 0) * count),
              fat: Math.round((selected.fat ?? 0) * count),
              protein: Math.round((selected.protein ?? 0) * count),
            })}
          </p>
          <label className="fd-serving-row">
            <span>
              {dict.food.servings} <span className="fd-muted">({servingText(selected)})</span>
            </span>
            <input
              type="number"
              inputMode="decimal"
              step="0.25"
              min="0.25"
              value={servings}
              onChange={(e) => setServings(e.target.value)}
            />
          </label>
          <button type="submit" className="fd-primary" disabled={pending || count <= 0}>
            {pending ? dict.food.adding : interpolate(dict.food.addToMeal, { meal: mealLabels[meal] })}
          </button>
        </form>
      ) : searching ? (
        <section>
          <div className="fd-section-head">
            <h3>{dict.food.searchResults}</h3>
          </div>
          {searchResults === null ? (
            <p className="page-loading">{dict.common.loading}</p>
          ) : searchResults.length === 0 ? (
            <p className="fd-empty">{interpolate(dict.food.noResults, { term: searchTerm.trim() })}</p>
          ) : (
            <ul className="fd-food-list">
              {searchResults.map((item) => (
                renderRow(item, 1)
              ))}
            </ul>
          )}
        </section>
      ) : recentFoods === null ? (
        <p className="page-loading">{dict.common.loading}</p>
      ) : recentFoods.length > 0 ? (
        <section>
          <div className="fd-section-head">
            <h3>{dict.food.recentlyLogged}</h3>
          </div>
          <ul className="fd-food-list">
            {recentFoods.map(({ item, servings: s }) => (
              renderRow(item, s)
            ))}
          </ul>
        </section>
      ) : (
        <section>
          <div className="fd-section-head">
            <h3>{dict.food.allFoods}</h3>
          </div>
          {searchResults && searchResults.length > 0 ? (
            <ul className="fd-food-list">
              {searchResults.map((item) => (
                renderRow(item, 1)
              ))}
            </ul>
          ) : (
            <p className="fd-empty">{dict.food.noFoodsYet}</p>
          )}
        </section>
      )}

      {toast && (
        <div className="fd-toast" role="status">
          <IconCheck width={18} height={18} /> {toast}
        </div>
      )}
    </div>
  );
}
