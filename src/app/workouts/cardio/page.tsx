"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { logCardioAction, listCardioLogs } from "@/actions/cardio";
import type { ActionState } from "@/actions/auth";
import type { CardioLog } from "@prisma/client";
import { useI18n, interpolate } from "@/components/I18nProvider";

const initialState: ActionState = {};

const ACTIVITY_KEYS = ["Running", "Cycling", "Jump Rope", "Rowing Machine", "Swimming", "Walking", "Other"] as const;

export default function CardioPage() {
  const { dict, locale } = useI18n();
  const [logs, setLogs] = useState<CardioLog[] | null>(null);
  const [state, setState] = useState<ActionState>(initialState);
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    listCardioLogs().then(setLogs);
  }, []);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    const result = await logCardioAction(initialState, formData);
    setPending(false);
    setState(result);
    if (!result.error) {
      formRef.current?.reset();
      listCardioLogs().then(setLogs);
    }
  }

  function activityLabel(activityType: string): string {
    return (dict.cardio.activityOptions as Record<string, string>)[activityType] ?? activityType;
  }

  return (
    <div>
      <Link href="/workouts" className="btn-secondary btn" style={{ display: "inline-block", marginBottom: 12 }}>
        {dict.workoutDetail.backToWorkouts}
      </Link>
      <h1>{dict.cardio.title}</h1>

      <div className="card">
        <h3>{dict.cardio.logSession}</h3>
        <form className="form" action={handleSubmit} ref={formRef}>
          <label>
            {dict.cardio.activity}
            <select name="activityType" defaultValue="Running">
              {ACTIVITY_KEYS.map((a) => (
                <option key={a} value={a}>
                  {activityLabel(a)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {dict.cardio.durationMinutes}
            <input type="number" name="durationMinutes" min="1" required />
          </label>
          <label>
            {dict.cardio.distanceKm}
            <input type="number" name="distanceKm" step="0.1" min="0" />
          </label>
          <label>
            {dict.cardio.caloriesBurned}
            <input type="number" name="caloriesBurned" min="0" />
          </label>
          {state.error && <p className="error">{state.error}</p>}
          <button type="submit" disabled={pending}>
            {pending ? dict.common.saving : dict.cardio.submit}
          </button>
        </form>
      </div>

      <h2>{dict.cardio.history}</h2>
      {logs === null ? (
        <p className="page-loading">{dict.common.loading}</p>
      ) : logs.length === 0 ? (
        <p>{dict.cardio.none}</p>
      ) : (
        <div className="card">
          {logs.map((log) => (
            <div className="list-row" key={log.id}>
              <div>
                <strong>{activityLabel(log.activityType)}</strong>
                <div>{new Date(log.date).toLocaleDateString(locale)}</div>
              </div>
              <div>
                {interpolate(dict.cardio.detail, { min: log.durationMinutes })}
                {log.distanceKm ? interpolate(dict.cardio.detailWithDistance, { km: log.distanceKm }) : ""}
                {log.caloriesBurned ? interpolate(dict.cardio.detailWithCalories, { kcal: log.caloriesBurned }) : ""}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
