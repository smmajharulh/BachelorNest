import type { Request } from "express";
import { ApiError } from "./ApiError.js";

/** Reads a route param as a plain string (Express 5 types it loosely). */
export function param(req: Request, name: string): string {
  const value = req.params[name];
  if (typeof value !== "string" || !value) throw ApiError.badRequest(`Missing "${name}"`);
  return value;
}
