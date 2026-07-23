"use client";

import { useEffect, useState } from "react";
import {
  listFoodItems,
  logFoodAction,
  createFoodItemAction,
  lookupBarcodeAction,
} from "@/actions/food";
import type { ActionState } from "@/actions/auth";
import type { FoodItem, MealType } from "@prisma/client";
import { useI18n, interpolate } from "./I18nProvider";
import { foodDisplayName } from "@/lib/foodName";
import BarcodeScanner from "./BarcodeScanner";
import MealScanFlow from "./MealScanFlow";

const initialState: ActionState = {};
const initialCustomState: ActionState & { reused?: boolean } = {};

export default function AddFoodPanel({
  mealType,
  mealLabel,
  date,
  onAdded,
  onClose,
}: {
  mealType: MealType;
  mealLabel: string;
  date: string;
  onAdded: () => void;
  onClose: () => void;
}) {
  const { dict, locale } = useI18n();

  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<FoodItem[]>([]);
  const [selectedFoodId, setSelectedFoodId] = useState("");
  const [selectedFoodLabel, setSelectedFoodLabel] = useState("");

  const [showCustomForm, setShowCustomForm] = useState(false);
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);
  const [showMealScan, setShowMealScan] = useState(false);
  const [pendingBarcode, setPendingBarcode] = useState("");
  const [barcodeStatus, setBarcodeStatus] = useState("");

  const [logState, setLogState] = useState<ActionState>(initialState);
  const [logPending, setLogPending] = useState(false);
  const [customState, setCustomState] = useState<ActionState & { reused?: boolean }>(initialCustomState);
  const [customPending, setCustomPending] = useState(false);

  useEffect(() => {
    const handle = setTimeout(() => {
      listFoodItems(searchTerm).then(setSearchResults);
    }, 250);
    return () => clearTimeout(handle);
  }, [searchTerm]);

  function selectResult(item: FoodItem) {
    setSelectedFoodId(String(item.id));
    setSelectedFoodLabel(foodDisplayName(item, locale));
  }

  async function handleLogSubmit(formData: FormData) {
    setLogPending(true);
    const result = await logFoodAction(initialState, formData);
    setLogPending(false);
    setLogState(result);
    if (!result.error) {
      setSelectedFoodId("");
      setSelectedFoodLabel("");
      setSearchTerm("");
      onAdded();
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
      setBarcodeStatus("");
      listFoodItems(searchTerm).then(setSearchResults);
    }
  }

  async function handleBarcodeDetected(code: string) {
    setShowBarcodeScanner(false);
    setBarcodeStatus(dict.food.lookingUp);
    const result = await lookupBarcodeAction(code);
    if (result.error) {
      setBarcodeStatus(result.error);
      return;
    }
    if (result.found && result.item) {
      selectResult(result.item);
      setBarcodeStatus("");
    } else {
      setPendingBarcode(result.barcode ?? code);
      setShowCustomForm(true);
      setBarcodeStatus(dict.food.barcodeNotFound);
    }
  }

  return (
    <div className="card add-food-panel">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3>{interpolate(dict.food.addToMeal, { meal: mealLabel })}</h3>
        <button type="button" className="btn-secondary" onClick={onClose}>
          {dict.common.cancel}
        </button>
      </div>

      <div style={{ display: "flex", gap: 8, margin: "10px 0" }}>
        <button type="button" className="btn-secondary" onClick={() => setShowBarcodeScanner(true)}>
          {dict.food.barcodeScan}
        </button>
        <button type="button" className="btn-secondary" onClick={() => setShowMealScan(!showMealScan)}>
          {dict.food.mealScan}
        </button>
      </div>

      {barcodeStatus && <p className="stat-label">{barcodeStatus}</p>}

      {showBarcodeScanner && (
        <BarcodeScanner onDetected={handleBarcodeDetected} onClose={() => setShowBarcodeScanner(false)} />
      )}

      {showMealScan && (
        <MealScanFlow
          mealType={mealType}
          date={date}
          onLogged={() => {
            setShowMealScan(false);
            onAdded();
          }}
          onClose={() => setShowMealScan(false)}
        />
      )}

      <form className="form" action={handleLogSubmit}>
        <input type="hidden" name="date" value={date} />
        <input type="hidden" name="mealType" value={mealType} />
        <input type="hidden" name="foodItemId" value={selectedFoodId} />
        <label>
          {dict.food.searchFood}
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setSelectedFoodId("");
              setSelectedFoodLabel("");
            }}
            placeholder={dict.food.searchPlaceholder}
          />
        </label>
        {searchResults.length > 0 && (
          <div className="food-result-list" role="listbox">
            {searchResults.map((item) => (
              <button
                type="button"
                key={item.id}
                role="option"
                aria-selected={selectedFoodId === String(item.id)}
                className={`food-result-item${selectedFoodId === String(item.id) ? " selected" : ""}`}
                onClick={() => selectResult(item)}
              >
                {interpolate(dict.food.searchResultLine, {
                  name: foodDisplayName(item, locale),
                  kcal: item.caloriesPerServing,
                  size: item.servingSize ?? dict.food.servingFallback,
                })}
              </button>
            ))}
          </div>
        )}
        {selectedFoodLabel && !searchResults.length && <p className="stat-label">{selectedFoodLabel}</p>}
        <label>
          {dict.food.servings}
          <input type="number" name="servings" step="0.25" min="0.25" defaultValue="1" />
        </label>
        {logState.error && <p className="error">{logState.error}</p>}
        <button type="submit" disabled={logPending || !selectedFoodId}>
          {logPending ? dict.food.adding : dict.food.addToLog}
        </button>
        <button type="button" className="btn-secondary" onClick={() => setShowCustomForm(!showCustomForm)}>
          {showCustomForm ? dict.common.cancel : dict.food.addCustom}
        </button>
      </form>

      {showCustomForm && (
        <form
          className="form"
          action={handleCustomSubmit}
          style={{ marginTop: 16, borderTop: "1px solid var(--border)", paddingTop: 16 }}
        >
          <input type="hidden" name="barcode" value={pendingBarcode} />
          <label>
            {dict.food.brandName}
            <input type="text" name="brandName" required />
          </label>
          <label>
            {dict.food.foodName}
            <input type="text" name="name" required />
          </label>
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
            {dict.food.fat}
            <input type="number" name="fat" step="0.1" min="0" />
          </label>
          <label>
            {dict.food.saturatedFat}
            <input type="number" name="saturatedFat" step="0.1" min="0" />
          </label>
          <label>
            {dict.food.polyunsaturatedFat}
            <input type="number" name="polyunsaturatedFat" step="0.1" min="0" />
          </label>
          <label>
            {dict.food.monounsaturatedFat}
            <input type="number" name="monounsaturatedFat" step="0.1" min="0" />
          </label>
          <label>
            {dict.food.transFat}
            <input type="number" name="transFat" step="0.1" min="0" />
          </label>
          <label>
            {dict.food.cholesterol}
            <input type="number" name="cholesterolMg" step="1" min="0" />
          </label>
          <label>
            {dict.food.sodium}
            <input type="number" name="sodiumMg" step="1" min="0" />
          </label>
          <label>
            {dict.food.potassium}
            <input type="number" name="potassiumMg" step="1" min="0" />
          </label>
          <label>
            {dict.food.carbs}
            <input type="number" name="carbs" step="0.1" min="0" />
          </label>
          <label>
            {dict.food.dietaryFiber}
            <input type="number" name="dietaryFiber" step="0.1" min="0" />
          </label>
          <label>
            {dict.food.sugars}
            <input type="number" name="sugars" step="0.1" min="0" />
          </label>
          <label>
            {dict.food.addedSugars}
            <input type="number" name="addedSugars" step="0.1" min="0" />
          </label>
          <label>
            {dict.food.sugarAlcohols}
            <input type="number" name="sugarAlcohols" step="0.1" min="0" />
          </label>
          <label>
            {dict.food.protein}
            <input type="number" name="protein" step="0.1" min="0" />
          </label>
          <label>
            {dict.food.vitaminA}
            <input type="number" name="vitaminAPct" step="1" min="0" />
          </label>
          <label>
            {dict.food.vitaminC}
            <input type="number" name="vitaminCPct" step="1" min="0" />
          </label>
          <label>
            {dict.food.calcium}
            <input type="number" name="calciumPct" step="1" min="0" />
          </label>
          <label>
            {dict.food.iron}
            <input type="number" name="ironPct" step="1" min="0" />
          </label>
          <label>
            {dict.food.vitaminD}
            <input type="number" name="vitaminDPct" step="1" min="0" />
          </label>
          {customState.error && <p className="error">{customState.error}</p>}
          {customState.success && customState.reused && <p className="stat-label">{dict.food.alreadyExists}</p>}
          <button type="submit" disabled={customPending}>
            {customPending ? dict.common.saving : dict.food.saveCustomFood}
          </button>
        </form>
      )}
    </div>
  );
}
