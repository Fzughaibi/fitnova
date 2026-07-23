import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

async function currentIp(): Promise<string | null> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return h.get("x-real-ip");
}

/**
 * Fire-and-forget audit trail for sensitive actions (login, register, profile changes,
 * workout plan CRUD, role changes). Never throws — a logging failure must not break the
 * request it's auditing.
 */
export async function writeAuditLog(entry: {
  userId: number | null;
  action: string;
  metadata?: Prisma.InputJsonValue;
}) {
  try {
    const ip = await currentIp();
    await prisma.auditLog.create({
      data: {
        userId: entry.userId,
        action: entry.action,
        metadata: entry.metadata,
        ip,
      },
    });
  } catch (err) {
    console.error("Failed to write audit log", entry.action, err);
  }
}
