"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { signToken } from "@/lib/auth/jwt";
import { setSessionCookie, clearSessionCookie } from "@/lib/auth/cookies";
import { getSessionUserId, requireUserId } from "@/lib/auth/session";
import { writeAuditLog } from "@/lib/audit/log";
import { registerSchema, loginSchema, updateProfileSchema } from "@/lib/validation/auth";

const PASSWORD_HASH_ROUNDS = 10;

export interface ActionState {
  error?: string;
  success?: boolean;
}

function firstIssueMessage(error: { issues: Array<{ message: string }> }): string {
  return error.issues[0]?.message ?? "Invalid input";
}

export async function registerAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssueMessage(parsed.error) };
  const { email, password, name, age, weightKg, heightCm, goal } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "An account with this email already exists" };

  const passwordHash = await bcrypt.hash(password, PASSWORD_HASH_ROUNDS);
  const user = await prisma.user.create({
    data: { email, passwordHash, name, age, weightKg, heightCm, goal },
  });

  const token = await signToken({ userId: user.id });
  await setSessionCookie(token);
  await writeAuditLog({ userId: user.id, action: "register", metadata: { email } });

  redirect("/welcome");
}

export async function loginAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Email and password are required" };
  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return { error: "Invalid email or password" };

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    await writeAuditLog({ userId: user.id, action: "login_failed", metadata: { email } });
    return { error: "Invalid email or password" };
  }

  const token = await signToken({ userId: user.id });
  await setSessionCookie(token);
  await writeAuditLog({ userId: user.id, action: "login" });

  redirect("/");
}

export async function logoutAction(): Promise<void> {
  const userId = await getSessionUserId();
  await clearSessionCookie();
  await writeAuditLog({ userId, action: "logout" });
  redirect("/login");
}

export async function updateProfileAction(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { error: "Login required" };

  const raw = Object.fromEntries(formData);
  const parsed = updateProfileSchema.safeParse({
    name: raw.name,
    age: raw.age === "" ? null : raw.age,
    weightKg: raw.weightKg === "" ? null : raw.weightKg,
    heightCm: raw.heightCm === "" ? null : raw.heightCm,
    goal: raw.goal === "" ? null : raw.goal,
  });
  if (!parsed.success) return { error: firstIssueMessage(parsed.error) };

  await prisma.user.update({ where: { id: userId }, data: parsed.data });
  await writeAuditLog({ userId, action: "update_profile" });

  revalidatePath("/profile");
  revalidatePath("/");
  return { success: true };
}
