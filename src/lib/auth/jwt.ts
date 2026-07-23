import { SignJWT, jwtVerify } from "jose";

const EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

export interface SessionPayload {
  userId: number;
}

function requireSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return new TextEncoder().encode(secret);
}

// jose (not jsonwebtoken) so this file works in both the Node runtime (Server Actions) and
// the Edge runtime (middleware) without a second JWT implementation.
export async function signToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(EXPIRES_IN)
    .sign(requireSecret());
}

export async function verifyToken(token: string): Promise<SessionPayload> {
  const { payload } = await jwtVerify(token, requireSecret());
  return { userId: payload.userId as number };
}
