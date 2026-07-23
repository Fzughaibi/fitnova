"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  updateSetAction,
  addSetAction,
  removeSetAction,
  removeExerciseFromSessionAction,
  deleteSessionAction,
  addExerciseToSessionAction,
  getPreviousPerformance,
  finishWorkoutAction,
} from "@/actions/workouts";
import { listExercises } from "@/actions/exercises";
import RestTimer from "./RestTimer";
import { useI18n, interpolate } from "./I18nProvider";
import type { ActionState } from "@/actions/auth";
import type { Exercise, WorkoutCategory } from "@prisma/client";

interface SessionSet {
  id: number;
  order: number;
  weightKg: number | null;
  reps: number | null;
  durationSeconds: number | null;
  completed: boolean;
}

interface SessionExercise {
  id: number;
  exerciseId: number;
  restSeconds: number | null;
  exercise: { id: number; name: string; muscleGroup: string | null; equipment: string | null };
  sets: SessionSet[];
}

interface SessionData {
  id: number;
  workoutPlan: { id: number; name: string; type: WorkoutCategory } | null;
  exercises: SessionExercise[];
}

const finishInitialState: ActionState = {};
const CATEGORIES: WorkoutCategory[] = ["GYM", "HOME", "CARDIO"];

function formatPrevSet(s: { weightKg: number | null; reps: number | null; durationSeconds: number | null }): string {
  if (s.weightKg && s.reps) return `${s.weightKg}kg x ${s.reps}`;
  if (s.reps) return `${s.reps} reps`;
  if (s.durationSeconds) return `${s.durationSeconds}s`;
  return "—";
}

export default function WorkoutSessionClient({ session }: { session: SessionData }) {
  const { dict } = useI18n();
  const router = useRouter();

  const [exercises, setExercises] = useState<SessionExercise[]>(session.exercises);
  const [previousMap, setPreviousMap] = useState<Record<number, SessionSet[]>>({});
  const [activeTimer, setActiveTimer] = useState<{ key: number; seconds: number } | null>(null);
  const [sessionError, setSessionError] = useState("");
  const [deletingWorkout, setDeletingWorkout] = useState(false);

  const [showAddExercise, setShowAddExercise] = useState(false);
  const [exerciseOptions, setExerciseOptions] = useState<Exercise[]>([]);
  const [filterTerm, setFilterTerm] = useState("");
  const [addExerciseCategory, setAddExerciseCategory] = useState<WorkoutCategory>("GYM");

  const [finishState, finishFormAction, finishPending] = useActionState(finishWorkoutAction, finishInitialState);

  useEffect(() => {
    exercises.forEach((ex) => {
      if (previousMap[ex.id] !== undefined) return;
      getPreviousPerformance(ex.exerciseId, session.id).then((sets) => {
        setPreviousMap((prev) => ({ ...prev, [ex.id]: sets }));
      });
    });
    // Only re-scan when exercises are added, not on every field edit — the guard above skips
    // exercises we've already fetched "previous" for.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercises.length]);

  useEffect(() => {
    if (showAddExercise) {
      listExercises(addExerciseCategory).then(setExerciseOptions);
    }
  }, [showAddExercise, addExerciseCategory]);

  function updateLocalSet(exerciseId: number, setId: number, patch: Partial<SessionSet>) {
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id === exerciseId ? { ...ex, sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)) } : ex
      )
    );
  }

  function persistSet(set: SessionSet) {
    updateSetAction(set.id, {
      weightKg: set.weightKg,
      reps: set.reps,
      durationSeconds: set.durationSeconds,
      completed: set.completed,
    });
  }

  function handleFieldChange(
    exerciseId: number,
    setId: number,
    field: "weightKg" | "reps" | "durationSeconds",
    value: string
  ) {
    updateLocalSet(exerciseId, setId, { [field]: value === "" ? null : Number(value) } as Partial<SessionSet>);
  }

  async function toggleComplete(exercise: SessionExercise, set: SessionSet) {
    const completed = !set.completed;
    const updated = { ...set, completed };
    updateLocalSet(exercise.id, set.id, { completed });
    await updateSetAction(set.id, {
      weightKg: updated.weightKg,
      reps: updated.reps,
      durationSeconds: updated.durationSeconds,
      completed,
    });
    if (completed && exercise.restSeconds) {
      setActiveTimer({ key: set.id, seconds: exercise.restSeconds });
    }
  }

  async function handleAddSet(exercise: SessionExercise) {
    const result = await addSetAction(exercise.id);
    if (result.set) {
      const newSet = result.set;
      setExercises((prev) => prev.map((ex) => (ex.id === exercise.id ? { ...ex, sets: [...ex.sets, newSet] } : ex)));
    }
  }

  async function handleRemoveSet(exercise: SessionExercise, setId: number) {
    setSessionError("");
    const result = await removeSetAction(setId);
    if (result.error) {
      setSessionError(result.error);
      return;
    }
    setExercises((prev) =>
      prev.map((ex) => (ex.id === exercise.id ? { ...ex, sets: ex.sets.filter((s) => s.id !== setId) } : ex))
    );
  }

  async function handleRemoveExercise(exercise: SessionExercise) {
    if (!window.confirm(dict.session.confirmRemoveExercise)) return;
    setSessionError("");
    const result = await removeExerciseFromSessionAction(exercise.id);
    if (result.error) {
      setSessionError(result.error);
      return;
    }
    setExercises((prev) => prev.filter((ex) => ex.id !== exercise.id));
  }

  async function handleDeleteWorkout() {
    if (!window.confirm(dict.session.confirmDeleteWorkout)) return;
    setSessionError("");
    setDeletingWorkout(true);
    const result = await deleteSessionAction(session.id);
    if (result.error) {
      setSessionError(result.error);
      setDeletingWorkout(false);
      return;
    }
    router.push("/workouts");
  }

  async function handleAddExercise(exerciseId: number) {
    const result = await addExerciseToSessionAction(session.id, exerciseId);
    if (result.logExercise) {
      setExercises((prev) => [...prev, result.logExercise!]);
      setShowAddExercise(false);
      setFilterTerm("");
    }
  }

  const filteredOptions = exerciseOptions.filter((ex) => ex.name.toLowerCase().includes(filterTerm.toLowerCase()));

  return (
    <div>
      <h1>{session.workoutPlan?.name ?? dict.session.emptyWorkout}</h1>
      {session.workoutPlan && <p>{interpolate(dict.session.startingFrom, { plan: session.workoutPlan.name })}</p>}

      {activeTimer && <RestTimer key={activeTimer.key} seconds={activeTimer.seconds} onDone={() => setActiveTimer(null)} />}

      {sessionError && <p className="error">{sessionError}</p>}

      {exercises.length === 0 && <p>{dict.session.noExercisesYet}</p>}

      {exercises.map((ex) => (
        <div className="card" key={ex.id}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <strong>{ex.exercise.name}</strong>
              <div className="stat-label" style={{ marginBottom: 8 }}>
                {ex.exercise.muscleGroup} · {ex.exercise.equipment}
              </div>
            </div>
            <button type="button" className="btn-secondary" onClick={() => handleRemoveExercise(ex)}>
              {dict.session.removeExercise}
            </button>
          </div>

          {ex.sets.map((s, i) => {
            const prevSet = previousMap[ex.id]?.[i];
            return (
              <div className="list-row" key={s.id} style={{ flexWrap: "wrap", gap: 8 }}>
                <span className="tag" style={{ marginBottom: 0 }}>
                  {interpolate(dict.workoutForm.setLabel, { n: i + 1 })}
                </span>
                <span className="stat-label" style={{ minWidth: 100 }}>
                  {dict.session.previous}: {prevSet ? formatPrevSet(prevSet) : "—"}
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder={dict.workoutForm.weightKg}
                  value={s.weightKg ?? ""}
                  onChange={(e) => handleFieldChange(ex.id, s.id, "weightKg", e.target.value)}
                  onBlur={() => persistSet(s)}
                  style={{ width: 128 }}
                />
                <input
                  type="number"
                  min="0"
                  placeholder={dict.workoutForm.reps}
                  value={s.reps ?? ""}
                  onChange={(e) => handleFieldChange(ex.id, s.id, "reps", e.target.value)}
                  onBlur={() => persistSet(s)}
                  style={{ width: 84 }}
                />
                <input
                  type="number"
                  min="0"
                  placeholder={dict.workoutForm.durationSeconds}
                  value={s.durationSeconds ?? ""}
                  onChange={(e) => handleFieldChange(ex.id, s.id, "durationSeconds", e.target.value)}
                  onBlur={() => persistSet(s)}
                  style={{ width: 128 }}
                />
                <button
                  type="button"
                  className={s.completed ? "btn" : "btn-secondary"}
                  onClick={() => toggleComplete(ex, s)}
                  aria-pressed={s.completed}
                >
                  ✓
                </button>
                {ex.sets.length > 1 && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => handleRemoveSet(ex, s.id)}
                    aria-label={dict.common.remove}
                    title={dict.common.remove}
                  >
                    ✕
                  </button>
                )}
              </div>
            );
          })}

          <button type="button" className="btn-secondary" onClick={() => handleAddSet(ex)} style={{ marginTop: 8 }}>
            {dict.workoutForm.addSet}
          </button>
        </div>
      ))}

      <div className="card">
        {!showAddExercise ? (
          <button type="button" className="btn-secondary" onClick={() => setShowAddExercise(true)}>
            {dict.session.addExercise}
          </button>
        ) : (
          <>
            <div className="tabs">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={addExerciseCategory === c ? "active" : ""}
                  onClick={() => setAddExerciseCategory(c)}
                >
                  {dict.workoutTypes[c]}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={filterTerm}
              onChange={(e) => setFilterTerm(e.target.value)}
              placeholder={dict.workoutForm.searchPlaceholder}
              style={{ width: "100%", marginBottom: 8 }}
            />
            <div style={{ maxHeight: 240, overflowY: "auto" }}>
              {filteredOptions.map((opt) => (
                <div className="list-row" key={opt.id}>
                  <div>{opt.name}</div>
                  <button type="button" className="btn-secondary" onClick={() => handleAddExercise(opt.id)}>
                    {dict.common.add}
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <form action={finishFormAction} className="card form">
        <input type="hidden" name="workoutLogId" value={session.id} />
        <label>
          {dict.session.duration}
          <input type="number" name="durationMinutes" min="1" />
        </label>
        <label>
          {dict.session.caloriesBurned}
          <input type="number" name="caloriesBurned" min="0" />
        </label>
        {finishState.error && <p className="error">{finishState.error}</p>}
        <button type="submit" disabled={finishPending}>
          {finishPending ? dict.session.finishing : dict.session.finishWorkout}
        </button>
        <button
          type="button"
          className="btn-danger-subtle"
          disabled={deletingWorkout}
          onClick={handleDeleteWorkout}
        >
          {deletingWorkout ? dict.common.deleting : dict.session.deleteWorkout}
        </button>
      </form>
    </div>
  );
}
