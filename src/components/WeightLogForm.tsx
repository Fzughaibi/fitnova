"use client";

import { useActionState } from "react";
import { logWeightAction } from "@/actions/progress";
import type { ActionState } from "@/actions/auth";
import { useI18n } from "./I18nProvider";

const initialState: ActionState = {};

export default function WeightLogForm() {
  const { dict } = useI18n();
  const [state, formAction, pending] = useActionState(logWeightAction, initialState);

  return (
    <form className="form" action={formAction} style={{ flexDirection: "row", alignItems: "flex-end", gap: 12 }}>
      <label style={{ flex: 1 }}>
        {dict.progress.logWeight}
        <input type="number" name="weightKg" step="0.1" min="20" required />
      </label>
      <button type="submit" disabled={pending}>
        {pending ? dict.common.saving : dict.common.save}
      </button>
      {state.error && <p className="error">{state.error}</p>}
      {state.success && <p>{dict.progress.saved}</p>}
    </form>
  );
}
