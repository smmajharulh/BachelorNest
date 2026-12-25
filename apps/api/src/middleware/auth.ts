import type { RequestHandler } from "express";
import type { Role } from "@bachelornest/shared";
import { prisma } from "../config/db.js";
import { ACCESS_COOKIE } from "../lib/cookies.js";
import { verifyAccessToken } from "../lib/jwt.js";
import { ApiError } from "../utils/ApiError.js";

export interface AuthUser {
  id: string;
  role: Role;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

function readToken(req: Parameters<RequestHandler>[0]) {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice(7); // for a future mobile app
  return req.cookies?.[ACCESS_COOKIE] as string | undefined;
}

/** Attaches req.user if a valid token is present; never rejects. */
export const optionalAuth: RequestHandler = async (req, _res, next) => {
  const token = readToken(req);
  if (token) {
    const payload = await verifyAccessToken(token);
    if (payload) req.user = { id: payload.sub, role: payload.role };
  }
  next();
};

/** Rejects with 401 unless a valid token is present. */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = readToken(req);
  const payload = token ? await verifyAccessToken(token) : null;
  if (!payload) throw ApiError.unauthorized();
  req.user = { id: payload.sub, role: payload.role };
  next();
};

/**
 * Checks the role against the database, not just the 15-minute token, so a demoted
 * or banned admin loses access immediately.
 */
export function requireRole(...roles: Role[]): RequestHandler {
  return async (req, _res, next) => {
    if (!req.user) throw ApiError.unauthorized();
    const row = await prisma.user.findUnique({ where: { id: req.user.id }, select: { role: true, isBanned: true } });
    if (!row || row.isBanned) throw ApiError.unauthorized();
    if (!roles.includes(row.role)) throw ApiError.forbidden();
    req.user.role = row.role;
    next();
  };
}
