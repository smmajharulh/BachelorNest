import type { CookieOptions, Response } from "express";
import { env, isProd } from "../config/env.js";

export const ACCESS_COOKIE = "bn_at";
export const REFRESH_COOKIE = "bn_rt";
/** When the login ends (ms since 1970), so the web app can log an open page out on time. */
export const SESSION_END_COOKIE = "bn_exp";

function base(): CookieOptions {
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  };
}

/**
 * With REMEMBER_LOGIN off (default) the refresh cookie has no expiry date, so the browser deletes it when it
 * closes and nobody is signed in automatically next time (the short access cookie dies within 15 minutes anyway).
 * The access cookie keeps its 15-minute lifetime: its disappearance is what tells the web app to refresh the session.
 */
export function setAuthCookies(res: Response, accessToken: string, refreshToken: string, sessionEndsAt: Date) {
  const remaining = Math.max(0, sessionEndsAt.getTime() - Date.now());
  res.cookie(ACCESS_COOKIE, accessToken, { ...base(), maxAge: Math.min(env.ACCESS_TOKEN_TTL_MIN * 60_000, remaining) });
  res.cookie(SESSION_END_COOKIE, String(sessionEndsAt.getTime()), { ...base(), maxAge: remaining });
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...base(),
    ...(env.REMEMBER_LOGIN ? { maxAge: remaining } : {}),
  });
}

export function clearAuthCookies(res: Response) {
  res.clearCookie(ACCESS_COOKIE, base());
  res.clearCookie(REFRESH_COOKIE, base());
  res.clearCookie(SESSION_END_COOKIE, base());
}
