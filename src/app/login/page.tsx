"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, type ActionState } from "@/actions/auth";
import { useI18n } from "@/components/I18nProvider";

const initialState: ActionState = {};

export default function LoginPage() {
  const { dict } = useI18n();
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <div className="auth-page">
      <h1>{dict.login.title}</h1>
      <form className="form" action={formAction}>
        <label>
          {dict.login.email}
          <input type="email" name="email" required />
        </label>
        <label>
          {dict.login.password}
          <input type="password" name="password" required />
        </label>
        {state?.error && <p className="error">{state.error}</p>}
        <button type="submit" disabled={pending}>
          {pending ? dict.login.submitting : dict.login.submit}
        </button>
      </form>
      <p>
        {dict.login.noAccount} <Link href="/register">{dict.login.registerLink}</Link>
      </p>
      <p>
        {dict.login.visitorPrompt} <Link href="/workouts">{dict.login.visitorLink}</Link>
      </p>
    </div>
  );
}
