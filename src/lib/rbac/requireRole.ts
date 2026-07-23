import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth/session";

export class ForbiddenError extends Error {
  constructor(message = "You don't have permission to do that") {
    super(message);
    this.name = "ForbiddenError";
  }
}

/**
 * For Server Actions/Route Handlers: confirms the caller is authenticated AND holds one of
 * `allowedRoles`. Only USER is exercised today; COACH/ADMIN are reserved for the Coach Portal
 * and admin tooling (Phase 6) so auth doesn't need to be re-architected later.
 */
export async function requireRole(allowedRoles: Role[]): Promise<{ userId: number; role: Role }> {
  const userId = await requireUserId();
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!user || !allowedRoles.includes(user.role)) {
    throw new ForbiddenError();
  }
  return { userId, role: user.role };
}
