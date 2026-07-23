import { cookies } from "next/headers";

export const SESSION_COOKIE = "fitnova_session";

const SEVEN_DAYS_SECONDS = 60 * 60 * 24 * 7;

/** Call only from a Server Action or Route Handler — Server Components can't mutate cookies. */
export async function setSessionCookie(token: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SEVEN_DAYS_SECONDS,
  });
}

/** Call only from a Server Action or Route Handler — Server Components can't mutate cookies. */
export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function readSessionCookie(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value;
}
