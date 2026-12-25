import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";

/** Keyed hash for OTP codes and refresh tokens (never store them in plain text). */
export function hashSecret(value: string) {
  return createHmac("sha256", env.JWT_REFRESH_SECRET).update(value).digest("hex");
}

export function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export function generateOtp(length = 6) {
  return Array.from({ length }, () => randomInt(0, 10)).join("");
}

export function randomToken(bytes = 48) {
  return randomBytes(bytes).toString("base64url");
}

/** Short random suffix for slugs, e.g. "k3x9q2". */
export function shortId(length = 6) {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  return Array.from({ length }, () => alphabet[randomInt(0, alphabet.length)]).join("");
}
