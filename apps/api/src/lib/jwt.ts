import { SignJWT, jwtVerify } from "jose";
import type { Role } from "@bachelornest/shared";
import { env } from "../config/env.js";

const accessKey = new TextEncoder().encode(env.JWT_ACCESS_SECRET);

export interface AccessPayload {
  sub: string; // user id
  role: Role;
}

export async function signAccessToken(payload: AccessPayload) {
  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${env.ACCESS_TOKEN_TTL_MIN}m`)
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
