import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { readSessionCookie } from "./cookies";
import { verifyToken } from "./jwt";

export class AuthError extends Error {
  constructor(message = "Login required") {
    super(message);
    this.name = "AuthError";
  }
}

/** Returns the current userId, or null if not authenticated / token invalid. */
export async function getSessionUserId(): Promise<number | null> {
  const token = await readSessionCookie();
  if (!token) return null;
  try {
    return (await verifyToken(token)).userId;
  } catch {
    return null;
  }
}

function publicUser<T extends { passwordHash: string }>({ passwordHash, ...rest }: T) {
  void passwordHash;
  return rest;
}

/** For Server Components/layouts: returns the current user or null. */
export async function getCurrentUser() {
  const userId = await getSessionUserId();
  if (!userId) return null;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return null;
  return publicUser(user);
}

/** For Server Components/pages that require auth: redirects to /login if unauthenticated. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** For Server Actions/Route Handlers: throws AuthError instead of redirecting. */
export async function requireUserId(): Promise<number> {
  const userId = await getSessionUserId();
  if (!userId) throw new AuthError();
  return userId;
}
