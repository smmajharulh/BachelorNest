import type { Request } from "express";
import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";
import { safeEqual } from "../lib/crypto.js";

/** Requests from our own Next.js server (server-side rendering) carry the internal key. */
export function isInternalRequest(req: Request) {
  const key = req.get("x-internal-key");
  return Boolean(env.INTERNAL_API_KEY && key && safeEqual(key, env.INTERNAL_API_KEY));
}

/** General limit for the whole API, logging in included. Skipped when AUTH_LIMITS_ENABLED is off (development). */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  skip: (req) => !env.AUTH_LIMITS_ENABLED || isInternalRequest(req),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, error: { message: "Too many requests, slow down a bit." } },
});

/**
 * Password logins (super admin, admins): failed attempts only. Each page counts separately.
 * Skipped when AUTH_LIMITS_ENABLED is off (development); always set it on for a public server.
 */
const passwordLoginLimiter = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    skip: () => !env.AUTH_LIMITS_ENABLED,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, error: { message: "Too many wrong passwords. Wait 15 minutes and try again." } },
  });
export const superAdminLoginLimiter = passwordLoginLimiter();
export const adminLoginLimiter = passwordLoginLimiter();

/** Limit for OTP / login endpoints. Skipped entirely when AUTH_LIMITS_ENABLED is off (development). */
export const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: env.AUTH_MAX_REQUESTS_PER_HOUR,
  skip: () => !env.AUTH_LIMITS_ENABLED,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, error: { message: "Too many attempts. Try again in an hour." } },
});
