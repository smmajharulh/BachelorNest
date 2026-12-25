import { Router } from "express";
import { firebaseLoginSchema, sendOtpSchema, superAdminLoginSchema, verifyOtpSchema } from "@bachelornest/shared";
import type { RequestHandler } from "express";
import { env } from "../../config/env.js";
import { ApiError } from "../../utils/ApiError.js";
import { requireAuth } from "../../middleware/auth.js";
import { adminLoginLimiter, authLimiter, superAdminLoginLimiter } from "../../middleware/rateLimit.js";
import { validate } from "../../middleware/validate.js";
import * as controller from "./auth.controller.js";

export const authRouter = Router();

/** SMS code login is off once Google sign-in is set up (unless OTP_LOGIN_ENABLED=true). */
const otpEnabled: RequestHandler = (_req, _res, next) => {
  if (!env.OTP_LOGIN_ENABLED) throw ApiError.notFound("Code login is turned off. Please continue with Google.");
  next();
};

authRouter.post("/firebase", authLimiter, validate({ body: firebaseLoginSchema }), controller.firebaseLogin);
authRouter.post("/otp/send", otpEnabled, authLimiter, validate({ body: sendOtpSchema }), controller.sendOtp);
authRouter.post("/otp/verify", otpEnabled, authLimiter, validate({ body: verifyOtpSchema }), controller.verifyOtp);
authRouter.post("/super-admin/login", superAdminLoginLimiter, validate({ body: superAdminLoginSchema }), controller.superAdminLogin);
authRouter.post("/admin/login", adminLoginLimiter, validate({ body: superAdminLoginSchema }), controller.adminLogin);
authRouter.post("/refresh", controller.refresh);
authRouter.post("/logout", controller.logout);
authRouter.get("/me", requireAuth, controller.me);
