"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { listExercises } from "@/actions/exercises";
import { createPlanAction, updatePlanAction } from "@/actions/workouts";
import { WORKOUT_TYPES } from "@/lib/constants";
import type { ActionState } from "@/actions/auth";
import type { Exercise, WorkoutCategory } from "@prisma/client";
import { useI18n, interpolate } from "./I18nProvider";

interface SetRow {
  targetWeightKg: string;
  targetReps: string;
  targetDurationSeconds: string;
}

interface Item {
  exerciseId: number;
  name: string;
  restSeconds: string;
  sets: SetRow[];
}

export interface InitialPlan {
  id: number;
  name: string;
  type: WorkoutCategory;
  description: string | null;
  items: Item[];
}

const initialState: ActionState = {};
const emptySet = (): SetRow => ({ targetWeightKg: "", targetReps: "", targetDurationSeconds: "" });

export default function WorkoutFormClient({ initial }: { initial?: InitialPlan }) {
  const { dict } = useI18n();
  const router = useRouter();
  const isEdit = Boolean(initial);

  const [name, setName] = useState(initial?.name ?? "");
  const [type, setType] = useState<WorkoutCategory>(initial?.type ?? "GYM");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [items, setItems] = useState<Item[]>(initial?.items ?? []);

  const [exerciseOptions, setExerciseOptions] = useState<Exercise[]>([]);
  const [filterTerm, setFilterTerm] = useState("");
  const [pickExerciseId, setPickExerciseId] = useState("");
  const [itemsError, setItemsError] = useState("");

  const action = isEdit ? updatePlanAction : createPlanAction;
  const [state, formAction, pending] = useActionState(action, initialState);

  useEffect(() => {
    listExercises(type).then(setExerciseOptions);
  }, [type]);

  useEffect(() => {
    if (state.success) {
      router.push("/workouts");
    }
  }, [state.success, router]);

  const filteredOptions = exerciseOptions.filter((ex) => ex.name.toLowerCase().includes(filterTerm.toLowerCase()));

  function addExercise() {
    if (!pickExerciseId) return;
    const exercise = exerciseOptions.find((ex) => ex.id === Number(pickExerciseId));
    if (!exercise) return;
    setItems([...items, { exerciseId: exercise.id, name: exercise.name, restSeconds: "90", sets: [emptySet()] }]);
    setPickExerciseId("");
  }

  function removeItem(index: number) {
    setItems(items.filter((_, i) => i !== index));
  }

  function moveItem(index: number, direction: 1 | -1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    setItems(next);
  }

  function updateRestSeconds(exerciseIndex: number, value: string) {
    setItems(items.map((it, i) => (i === exerciseIndex ? { ...it, restSeconds: value } : it)));
  }

  function updateSet(exerciseIndex: number, setIndex: number, field: keyof SetRow, value: string) {
    setItems(
      items.map((it, i) =>
        i === exerciseIndex
          ? { ...it, sets: it.sets.map((s, j) => (j === setIndex ? { ...s, [field]: value } : s)) }
          : it
      )
    );
  }

  function addSet(exerciseIndex: number) {
    setItems(
      items.map((it, i) => {
        if (i !== exerciseIndex) return it;
        const last = it.sets[it.sets.length - 1];
        return { ...it, sets: [...it.sets, last ? { ...last } : emptySet()] };
      })
    );
  }

  function removeSet(exerciseIndex: number, setIndex: number) {
    setItems(
      items.map((it, i) => (i === exerciseIndex ? { ...it, sets: it.sets.filter((_, j) => j !== setIndex) } : it))
    );
  }

  function handleSubmit(formData: FormData) {
    if (items.length === 0 || items.some((it) => it.sets.length === 0)) {
      setItemsError(dict.workoutForm.addAtLeastOne);
      return;
    }
    setItemsError("");
    formData.set(
      "exercisesJson",
      JSON.stringify(
        items.map((it) => ({
          exerciseId: it.exerciseId,
          restSeconds: it.restSeconds === "" ? null : Number(it.restSeconds),
          sets: it.sets.map((s) => ({
            targetWeightKg: s.targetWeightKg === "" ? null : Number(s.targetWeightKg),
            targetReps: s.targetReps === "" ? null : Number(s.targetReps),
            targetDurationSeconds: s.targetDurationSeconds === "" ? null : Number(s.targetDurationSeconds),
          })),
        }))
      )
    );
    formAction(formData);
  }

  return (
    <div>
      <h1>{isEdit ? dict.workoutForm.editTitle : dict.workoutForm.createTitle}</h1>
      <p>{dict.workoutForm.intro}</p>

      <form className="form" action={handleSubmit} style={{ maxWidth: 640 }}>
        {isEdit && initial && <input type="hidden" name="id" value={initial.id} />}
        <label>
          {dict.register.name}
          <input
            type="text"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={dict.workoutForm.namePlaceholder}
            required
          />
        </label>
        <label>
          {dict.workoutForm.type}
          <select name="type" value={type} onChange={(e) => setType(e.target.value as WorkoutCategory)}>
            {WORKOUT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {dict.workoutTypes[t.value]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {dict.workoutForm.description}
          <input
            type="text"
            name="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={dict.workoutForm.descriptionPlaceholder}
          />
        </label>

        <div className="card">
          <h3>{dict.workoutForm.addExercises}</h3>
          <label>
            {interpolate(dict.workoutForm.filterExercises, { type: dict.workoutTypes[type] })}
            <input
              type="text"
              value={filterTerm}
              onChange={(e) => setFilterTerm(e.target.value)}
              placeholder={dict.workoutForm.searchPlaceholder}
            />
          </label>
          <div style={{ display: "flex", gap: 8 }}>
            <select value={pickExerciseId} onChange={(e) => setPickExerciseId(e.target.value)} style={{ flex: 1 }}>
              <option value="">{dict.workoutForm.selectExercise}</option>
              {filteredOptions.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({ex.muscleGroup})
                </option>
              ))}
            </select>
            <button type="button" onClick={addExercise}>
              {dict.common.add}
            </button>
          </div>
        </div>

        {items.map((it, exerciseIndex) => (
          <div className="card" key={`${it.exerciseId}-${exerciseIndex}`}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
              <strong>
                {exerciseIndex + 1}. {it.name}
              </strong>
              <div style={{ display: "flex", gap: 4 }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => moveItem(exerciseIndex, -1)}
                  disabled={exerciseIndex === 0}
                >
                  &uarr;
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => moveItem(exerciseIndex, 1)}
                  disabled={exerciseIndex === items.length - 1}
                >
                  &darr;
                </button>
                <button type="button" className="btn-secondary" onClick={() => removeItem(exerciseIndex)}>
                  {dict.common.remove}
                </button>
              </div>
            </div>

            <label style={{ maxWidth: 220, marginTop: 8 }}>
              {dict.workoutForm.restSecondsLabel}
              <input
                type="number"
                min="0"
                value={it.restSeconds}
                onChange={(e) => updateRestSeconds(exerciseIndex, e.target.value)}
              />
            </label>

            <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
              {it.sets.map((s, setIndex) => (
                <div key={setIndex} className="list-row" style={{ flexWrap: "wrap", gap: 8 }}>
                  <span className="tag" style={{ marginBottom: 0 }}>
                    {interpolate(dict.workoutForm.setLabel, { n: setIndex + 1 })}
                  </span>
                  <label style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    {dict.workoutForm.weightKg}
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={s.targetWeightKg}
                      onChange={(e) => updateSet(exerciseIndex, setIndex, "targetWeightKg", e.target.value)}
                      style={{ width: 70 }}
                    />
                  </label>
                  <label style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    {dict.workoutForm.reps}
                    <input
                      type="number"
                      min="0"
                      value={s.targetReps}
                      onChange={(e) => updateSet(exerciseIndex, setIndex, "targetReps", e.target.value)}
                      style={{ width: 60 }}
                    />
                  </label>
                  <label style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    {dict.workoutForm.durationSeconds}
                    <input
                      type="number"
                      min="0"
                      value={s.targetDurationSeconds}
                      onChange={(e) => updateSet(exerciseIndex, setIndex, "targetDurationSeconds", e.target.value)}
                      style={{ width: 70 }}
                    />
                  </label>
                  <button type="button" className="btn-secondary" onClick={() => removeSet(exerciseIndex, setIndex)}>
                    {dict.common.remove}
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="btn-secondary"
                onClick={() => addSet(exerciseIndex)}
                style={{ alignSelf: "flex-start" }}
              >
                {dict.workoutForm.addSet}
              </button>
            </div>
          </div>
        ))}

        {(itemsError || state.error) && <p className="error">{itemsError || state.error}</p>}
        <button type="submit" disabled={pending}>
          {pending ? dict.common.saving : isEdit ? dict.workoutForm.saveChanges : dict.workoutForm.createWorkout}
        </button>
      </form>
    </div>
  );
}
