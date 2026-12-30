import { SignJWT, jwtVerify } from "jose";
import type { Role } from "@bachelornest/shared";
import { env } from "../config/env.js";

const accessKey = new TextEncoder().encode(env.JWT_ACCESS_SECRET);

export interface AccessPayload {
  sub: string; // user id
  role: Role;
}

/** Lasts ACCESS_TOKEN_TTL_MIN, but never past the end of the login session. */
export async function signAccessToken(payload: AccessPayload, sessionEndsAt?: Date) {
  const expiresAt = Math.min(Date.now() + env.ACCESS_TOKEN_TTL_MIN * 60_000, sessionEndsAt?.getTime() ?? Infinity);
  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(new Date(expiresAt))
    .sign(accessKey);
}

export async function verifyAccessToken(token: string): Promise<AccessPayload | null> {
  try {
    const { payload } = await jwtVerify(token, accessKey, { algorithms: ["HS256"] });
    if (!payload.sub || typeof payload.role !== "string") return null;
    return { sub: payload.sub, role: payload.role as Role };
  } catch {
    return null;
  }
}
