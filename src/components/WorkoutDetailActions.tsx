"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { startWorkoutAction, deletePlanAction, duplicatePlanAction } from "@/actions/workouts";
import { useI18n } from "./I18nProvider";

export function StartWorkoutButton({
  planId,
  label,
  pendingLabel,
  className,
  ariaLabel,
  children,
}: {
  planId: number | null;
  label?: string;
  pendingLabel?: string;
  className?: string;
  /** For icon-only buttons (the routine row's play button). */
  ariaLabel?: string;
  /** Replaces the text label, e.g. with an icon. */
  children?: ReactNode;
}) {
  const { dict } = useI18n();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleClick() {
    setPending(true);
    setError("");
    const result = await startWorkoutAction(planId);
    if (result.error || !result.workoutLogId) {
      setError(result.error ?? "Could not start workout");
      setPending(false);
      return;
    }
    router.push(`/workouts/session/${result.workoutLogId}`);
  }

  return (
    <div className="start-workout">
      {error && <p className="error">{error}</p>}
      <button onClick={handleClick} disabled={pending} className={className} aria-label={ariaLabel} aria-busy={pending}>
        {children
          ? children
          : pending
            ? (pendingLabel ?? dict.workoutDetail.logging)
            : (label ?? dict.workoutDetail.logThisWorkout)}
      </button>
    </div>
  );
}

export function DuplicatePlanButton({ planId }: { planId: number }) {
  const { dict } = useI18n();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleClick() {
    setPending(true);
    setError("");
    const result = await duplicatePlanAction(planId);
    if (result.error || !result.planId) {
      setError(result.error ?? "Could not copy plan");
      setPending(false);
      return;
    }
    router.push(`/workouts/${result.planId}/edit`);
  }

  return (
    <div style={{ marginBottom: 16 }}>
      <button className="btn-secondary" onClick={handleClick} disabled={pending}>
        {pending ? dict.workoutDetail.duplicating : dict.workoutDetail.duplicate}
      </button>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

export function EditDeletePlanButtons({ planId }: { planId: number }) {
  const { dict } = useI18n();
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    if (!window.confirm(dict.workoutDetail.confirmDelete)) return;
    setDeleting(true);
    setError("");
    const result = await deletePlanAction(planId);
    if (result.error) {
      setError(result.error);
      setDeleting(false);
      return;
    }
    router.push("/workouts");
  }

  return (
    <div style={{ display: "flex", gap: 8, marginBottom: 16, flexDirection: "column" }}>
      <div style={{ display: "flex", gap: 8 }}>
        <button className="btn-secondary" onClick={() => router.push(`/workouts/${planId}/edit`)}>
          {dict.common.edit}
        </button>
        <button className="btn-secondary" onClick={handleDelete} disabled={deleting}>
          {deleting ? dict.common.deleting : dict.common.delete}
        </button>
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
