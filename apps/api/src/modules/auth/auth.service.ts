import type { FirebaseLoginInput, Role, SuperAdminLoginInput, VerifyOtpInput } from "@bachelornest/shared";
import { prisma } from "../../config/db.js";
import { env, isProd } from "../../config/env.js";
import { generateOtp, hashSecret, randomToken, safeEqual } from "../../lib/crypto.js";
import { signAccessToken } from "../../lib/jwt.js";
import { verifyPassword } from "../../lib/password.js";
import { verifyGoogleIdToken } from "../../lib/firebase.js";
import { sendSms } from "../../lib/sms.js";
import { ApiError } from "../../utils/ApiError.js";
import { publicUserSelect } from "../users/users.service.js";

const OTP_TTL_MIN = 5;
const REUSE_GRACE_MS = 15_000;
const newSessionEnd = () => new Date(Date.now() + env.SESSION_TTL_MIN * 60_000);
const SUPER_ADMIN_OTP_MSG = "This account signs in with a password at /super-admin/login.";

/**
 * Password login for staff (no SMS code, so a SIM swap can't take the account).
 * The super admin signs in at /super-admin/login, admins at /admin/login.
 */
async function passwordLogin(input: SuperAdminLoginInput, role: "SUPER_ADMIN" | "ADMIN", userAgent?: string) {
  const user = await prisma.user.findUnique({
    where: { phone: input.phone },
    select: { id: true, role: true, isBanned: true, passwordHash: true },
  });
  const valid = await verifyPassword(input.password, user?.role === role ? user.passwordHash : null);
  if (!user || !valid || user.role !== role || user.isBanned) {
    throw ApiError.unauthorized("Wrong phone number or password.");
  }
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  const tokens = await issueTokens(user.id, user.role, userAgent);
  const publicUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: publicUserSelect });
  return { user: publicUser, ...tokens };
}

export const superAdminLogin = (input: SuperAdminLoginInput, userAgent?: string) => passwordLogin(input, "SUPER_ADMIN", userAgent);
export const adminLogin = (input: SuperAdminLoginInput, userAgent?: string) => passwordLogin(input, "ADMIN", userAgent);

export async function sendOtp(phone: string) {
  const hourAgo = new Date(Date.now() - 60 * 60_000);
  const recent = await prisma.otpCode.count({ where: { phone, createdAt: { gte: hourAgo } } });
  if (env.AUTH_LIMITS_ENABLED && recent >= env.OTP_MAX_PER_HOUR) throw ApiError.tooMany("Too many codes requested. Try again in an hour.");

  const existing = await prisma.user.findUnique({ where: { phone }, select: { isBanned: true, role: true } });
  if (existing?.isBanned) throw ApiError.forbidden("This account has been suspended.");
  if (existing?.role === "SUPER_ADMIN") throw ApiError.forbidden(SUPER_ADMIN_OTP_MSG);

  const code = generateOtp();
  const otp = await prisma.otpCode.create({
    data: { phone, codeHash: hashSecret(code), expiresAt: new Date(Date.now() + OTP_TTL_MIN * 60_000) },
  });
  try {
    await sendSms(phone, `Your BachelorNest code is ${code}. It expires in ${OTP_TTL_MIN} minutes.`);
  } catch (err) {
    // A code that never arrived must not count against the hourly limit.
    await prisma.otpCode.delete({ where: { id: otp.id } }).catch(() => {});
    throw err;
  }

  return {
    expiresInSec: OTP_TTL_MIN * 60,
    isNewUser: !existing,
    // Only exposed in development so you can log in without an SMS provider.
    ...(isProd || env.SMS_PROVIDER !== "console" ? {} : { devCode: code }),
  };
}

/**
 * Verifies the OTP. For a brand new phone number without `name`, returns
 * { needsSignup: true } WITHOUT consuming the code, so the client can ask for
 * the name/role and submit again with the same code.
 */
export async function verifyOtp(input: VerifyOtpInput, userAgent?: string) {
  const otp = await prisma.otpCode.findFirst({
    where: { phone: input.phone, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!otp) throw ApiError.badRequest("Code expired. Please request a new one.");
  if (env.AUTH_LIMITS_ENABLED && otp.attempts >= env.OTP_MAX_ATTEMPTS) throw ApiError.tooMany("Too many wrong attempts. Request a new code.");

  if (!safeEqual(otp.codeHash, hashSecret(input.code))) {
    await prisma.otpCode.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
    throw ApiError.badRequest("Wrong code. Please check and try again.");
  }

  let user = await prisma.user.findUnique({ where: { phone: input.phone } });

  if (!user) {
    if (!input.name) return { needsSignup: true as const };
    user = await prisma.user.create({
      data: { phone: input.phone, name: input.name, role: input.role ?? "TENANT", isPhoneVerified: true },
    });
  }
  if (user.isBanned) throw ApiError.forbidden("This account has been suspended.");
  if (user.role === "SUPER_ADMIN") throw ApiError.forbidden(SUPER_ADMIN_OTP_MSG);

  // Code is single-use: remove all codes for this phone.
  await prisma.otpCode.deleteMany({ where: { phone: input.phone } });
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date(), isPhoneVerified: true },
  });

  const tokens = await issueTokens(user.id, user.role, userAgent);
  const publicUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: publicUserSelect });
  return { needsSignup: false as const, user: publicUser, ...tokens };
}

/**
 * "Continue with Google" (Firebase). A known Google account logs straight in. An existing account
 * whose email matches the verified Google email is linked to it. A new person gets
 * { needsSignup } and sends the same token again with name, mobile number and role.
 */
export async function firebaseLogin(input: FirebaseLoginInput, userAgent?: string) {
  const google = await verifyGoogleIdToken(input.idToken);

  let user = await prisma.user.findUnique({ where: { firebaseUid: google.uid } });
  if (!user) {
    const byEmail = await prisma.user.findUnique({ where: { email: google.email } });
    if (byEmail && !byEmail.firebaseUid) {
      user = await prisma.user.update({ where: { id: byEmail.id }, data: { firebaseUid: google.uid } });
    } else if (byEmail) {
      throw ApiError.conflict("This email is already linked to a different Google account.");
    }
  }

  if (!user) {
    if (!input.name || !input.phone) {
      return { needsSignup: true as const, email: google.email, name: google.name };
    }
    const role = input.role ?? "TENANT";
    if (role === "TENANT" && !input.gender) {
      throw ApiError.badRequest("Please choose your gender", { gender: ["Please choose your gender"] });
    }
    const phoneTaken = await prisma.user.findUnique({ where: { phone: input.phone }, select: { id: true } });
    if (phoneTaken) {
      throw ApiError.conflict(
        "This mobile number already has an account. If it's yours, ask us to link it to your Google email.",
      );
    }
    user = await prisma.user.create({
      data: {
        firebaseUid: google.uid,
        email: google.email,
        name: input.name,
        phone: input.phone,
        role,
        gender: input.gender,
        avatarUrl: google.picture,
      },
    });
  }

  if (user.isBanned) throw ApiError.forbidden("This account has been suspended.");
  if (user.role === "SUPER_ADMIN") throw ApiError.forbidden(SUPER_ADMIN_OTP_MSG);

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  const tokens = await issueTokens(user.id, user.role, userAgent);
  const publicUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: publicUserSelect });
  return { needsSignup: false as const, user: publicUser, ...tokens };
}

/** `sessionEndsAt` is fixed at login; refreshing passes it on unchanged, so nobody stays logged in past it. */
async function issueTokens(userId: string, role: Role, userAgent?: string, sessionEndsAt = newSessionEnd()) {
  const refreshToken = randomToken();
  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: hashSecret(refreshToken),
      userAgent: userAgent?.slice(0, 255),
      expiresAt: sessionEndsAt,
    },
  });
  const accessToken = await signAccessToken({ sub: userId, role }, sessionEndsAt);
  return { accessToken, refreshToken, sessionEndsAt };
}

/** Rotates the refresh token (old one is revoked). The login still ends at its original time. */
export async function refresh(refreshToken: string | undefined, userAgent?: string) {
  if (!refreshToken) throw ApiError.unauthorized();
  const row = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashSecret(refreshToken) },
    include: { user: { select: { id: true, role: true, isBanned: true } } },
  });

  if (!row || row.expiresAt < new Date() || row.user.isBanned) throw ApiError.unauthorized();

  // min(): logins from before the time limit existed had 30 days; they now end within the limit too.
  const sessionEndsAt = new Date(Math.min(row.expiresAt.getTime(), newSessionEnd().getTime()));

  if (row.revokedAt) {
    // Parallel requests (e.g. page + prefetch) can race to refresh with the same token.
    // Allow that for a few seconds right after rotation.
    if (Date.now() - row.revokedAt.getTime() < REUSE_GRACE_MS) {
      return issueTokens(row.user.id, row.user.role, userAgent, sessionEndsAt);
    }
    // A long-revoked token was reused → possible theft. Kill every session of this user.
    await prisma.refreshToken.updateMany({
      where: { userId: row.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw ApiError.unauthorized();
  }

  await prisma.refreshToken.update({ where: { id: row.id }, data: { revokedAt: new Date() } });
  return issueTokens(row.user.id, row.user.role, userAgent, sessionEndsAt);
}

export async function logout(refreshToken: string | undefined) {
  if (!refreshToken) return;
  // Delete (not revoke) so the rotation grace window can never revive a logged-out session.
  await prisma.refreshToken.deleteMany({ where: { tokenHash: hashSecret(refreshToken) } });
}
