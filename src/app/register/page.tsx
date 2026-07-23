"use client";

import { useActionState } from "react";
import Link from "next/link";
import { registerAction, type ActionState } from "@/actions/auth";
import { GOAL_OPTIONS } from "@/lib/constants";
import { useI18n } from "@/components/I18nProvider";

const initialState: ActionState = {};

export default function RegisterPage() {
  const { dict } = useI18n();
  const [state, formAction, pending] = useActionState(registerAction, initialState);

  return (
    <div className="auth-page">
      <h1>{dict.register.title}</h1>
      <form className="form" action={formAction}>
        <label>
          {dict.register.name}
          <input type="text" name="name" required />
        </label>
        <label>
          {dict.register.email}
          <input type="email" name="email" required />
        </label>
        <label>
          {dict.register.password}
          <input type="password" name="password" minLength={8} required />
        </label>
        <label>
          {dict.register.age}
          <input type="number" name="age" min="10" max="100" required />
        </label>
        <label>
          {dict.register.weightKg}
          <input type="number" name="weightKg" step="0.1" min="20" required />
        </label>
        <label>
          {dict.register.heightCm}
          <input type="number" name="heightCm" step="0.1" min="100" required />
        </label>
        <label>
          {dict.register.goal}
          <select name="goal" defaultValue="" required>
            <option value="" disabled>
              {dict.register.selectGoal}
            </option>
            {GOAL_OPTIONS.map((g) => (
              <option key={g.value} value={g.value}>
                {dict.goals[g.value]}
              </option>
            ))}
          </select>
        </label>
        {state?.error && <p className="error">{state.error}</p>}
        <button type="submit" disabled={pending}>
          {pending ? dict.register.submitting : dict.register.submit}
        </button>
      </form>
      <p>
        {dict.register.haveAccount} <Link href="/login">{dict.register.loginLink}</Link>
      </p>
      <p>
        {dict.register.visitorPrompt} <Link href="/workouts">{dict.register.visitorLink}</Link>
      </p>
    </div>
  );
}
