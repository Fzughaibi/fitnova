"use client";

import { useState } from "react";
import { analyzeMealPhotoAction, confirmMealScanAction, type MealScanItem } from "@/actions/food";
import { useUploadThing } from "@/lib/uploads/client";
import { useI18n } from "./I18nProvider";
import type { MealType } from "@prisma/client";

export default function MealScanFlow({
  mealType,
  date,
  onLogged,
  onClose,
}: {
  mealType: MealType;
  date: string;
  onLogged: () => void;
  onClose: () => void;
}) {
  const { dict } = useI18n();
  const [items, setItems] = useState<MealScanItem[] | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  const { startUpload, isUploading } = useUploadThing("mealScanImage", {
    onClientUploadComplete: async (res) => {
      const imageUrl = res?.[0]?.serverData.imageUrl;
      if (!imageUrl) return;
      setAnalyzing(true);
      setError("");
      const result = await analyzeMealPhotoAction(imageUrl);
      setAnalyzing(false);
      if (result.error) {
        setError(result.error);
        return;
      }
      setItems(result.items ?? []);
    },
    onUploadError: (err) => setError(err.message),
  });

  function updateItem(index: number, patch: Partial<MealScanItem>) {
    setItems((prev) => (prev ? prev.map((it, i) => (i === index ? { ...it, ...patch } : it)) : prev));
  }

  function removeItem(index: number) {
    setItems((prev) => (prev ? prev.filter((_, i) => i !== index) : prev));
  }

  async function handleConfirm() {
    if (!items || items.length === 0) return;
    setConfirming(true);
    setError("");
    const result = await confirmMealScanAction(items, mealType, date);
    setConfirming(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    onLogged();
  }

  const busy = isUploading || analyzing;

  return (
    <div className="card" style={{ marginTop: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong>{dict.food.mealScanReviewTitle}</strong>
        <button type="button" className="btn-secondary" onClick={onClose}>
          {dict.common.cancel}
        </button>
      </div>

      {!items && (
        <label className="btn-secondary" style={{ display: "inline-block", marginTop: 10, cursor: "pointer" }}>
          {busy ? (analyzing ? dict.food.mealScanAnalyzing : dict.food.mealScanUploading) : dict.food.mealScan}
          <input
            type="file"
            accept="image/*"
            hidden
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) startUpload([file]);
            }}
          />
        </label>
      )}

      {error && <p className="error">{error}</p>}

      {items && items.length === 0 && <p>{dict.food.mealScanEmpty}</p>}

      {items && items.length > 0 && (
        <div style={{ marginTop: 10 }}>
          {items.map((item, i) => (
            <div className="meal-scan-item" key={i}>
              <input
                type="text"
                value={item.name}
                onChange={(e) => updateItem(i, { name: e.target.value })}
                style={{ flex: 1 }}
              />
              <input
                type="number"
                min="0"
                value={item.estimatedCalories}
                onChange={(e) => updateItem(i, { estimatedCalories: Number(e.target.value) || 0 })}
                placeholder={dict.food.caloriesPerServing}
                style={{ width: 80 }}
              />
              <button type="button" className="btn-secondary" onClick={() => removeItem(i)}>
                {dict.common.remove}
              </button>
            </div>
          ))}
          <button type="button" onClick={handleConfirm} disabled={confirming} style={{ marginTop: 10 }}>
            {confirming ? dict.common.saving : dict.food.addAllToLog}
          </button>
        </div>
      )}
    </div>
  );
}
