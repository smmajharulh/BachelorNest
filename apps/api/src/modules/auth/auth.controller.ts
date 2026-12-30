import type { Request, Response } from "express";
import type { FirebaseLoginInput, SendOtpInput, SuperAdminLoginInput, VerifyOtpInput } from "@bachelornest/shared";
import { REFRESH_COOKIE, clearAuthCookies, setAuthCookies } from "../../lib/cookies.js";
import { ApiError } from "../../utils/ApiError.js";
import { ok } from "../../utils/response.js";
import * as users from "../users/users.service.js";
import * as service from "./auth.service.js";

export async function sendOtp(_req: Request, res: Response) {
  const { phone } = res.locals.body as SendOtpInput;
  ok(res, await service.sendOtp(phone));
}

export async function verifyOtp(req: Request, res: Response) {
  const result = await service.verifyOtp(res.locals.body as VerifyOtpInput, req.get("user-agent"));
  if (result.needsSignup) return ok(res, { needsSignup: true });

  setAuthCookies(res, result.accessToken, result.refreshToken, result.sessionEndsAt);
  ok(res, { needsSignup: false, user: result.user });
}

export async function firebaseLogin(req: Request, res: Response) {
  const result = await service.firebaseLogin(res.locals.body as FirebaseLoginInput, req.get("user-agent"));
  if (result.needsSignup) return ok(res, { needsSignup: true, email: result.email, name: result.name });
  setAuthCookies(res, result.accessToken, result.refreshToken, result.sessionEndsAt);
  ok(res, { needsSignup: false, user: result.user });
}

export async function superAdminLogin(req: Request, res: Response) {
  const result = await service.superAdminLogin(res.locals.body as SuperAdminLoginInput, req.get("user-agent"));
  setAuthCookies(res, result.accessToken, result.refreshToken, result.sessionEndsAt);
  ok(res, { user: result.user });
}

export async function adminLogin(req: Request, res: Response) {
  const result = await service.adminLogin(res.locals.body as SuperAdminLoginInput, req.get("user-agent"));
  setAuthCookies(res, result.accessToken, result.refreshToken, result.sessionEndsAt);
  ok(res, { user: result.user });
}

export async function refresh(req: Request, res: Response) {
  try {
    const tokens = await service.refresh(req.cookies?.[REFRESH_COOKIE], req.get("user-agent"));
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken, tokens.sessionEndsAt);
    ok(res, { refreshed: true });
  } catch (err) {
    // Only an invalid/expired session clears cookies; a DB hiccup (500) must not log the user out.
    if (err instanceof ApiError && err.statusCode === 401) clearAuthCookies(res);
    throw err;
  }
}

export async function logout(req: Request, res: Response) {
  await service.logout(req.cookies?.[REFRESH_COOKIE]);
  clearAuthCookies(res);
  ok(res, { loggedOut: true });
}

export async function me(req: Request, res: Response) {
  const user = await users.getPublicUser(req.user!.id);
  if (!user || user.isBanned) throw ApiError.unauthorized();
  ok(res, user);
}
