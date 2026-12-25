import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError, z } from "zod";
import { MulterError } from "multer";
import { LIMITS, type ApiFailure } from "@bachelornest/shared";
import { ApiError } from "../utils/ApiError.js";
import { logger } from "../lib/logger.js";
import { isProd } from "../config/env.js";
import { reportError } from "../lib/sentry.js";

export const notFound: RequestHandler = (req, _res, next) => {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
};

// Express 5 forwards rejected promises from async handlers here automatically.
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  let status = 500;
  let body: ApiFailure = { success: false, error: { message: "Something went wrong" } };

  if (err instanceof ApiError) {
    status = err.statusCode;
    body.error = { message: err.message, code: err.code, details: err.details };
  } else if (err instanceof MulterError) {
    status = 400;
    const messages: Partial<Record<MulterError["code"], string>> = {
      LIMIT_FILE_SIZE: `Each photo must be under ${LIMITS.MAX_IMAGE_SIZE_MB} MB`,
      LIMIT_FILE_COUNT: `You can upload at most ${LIMITS.MAX_IMAGES_PER_LISTING} photos`,
    };
    body.error = { message: messages[err.code] ?? err.message, code: err.code };
  } else if (err instanceof ZodError) {
    status = 400;
    body.error = {
      message: "Validation failed",
      code: "VALIDATION_ERROR",
      details: z.flattenError(err).fieldErrors,
    };
  } else if (typeof err?.status === "number" && err.status >= 400 && err.status < 500) {
    // body-parser errors: malformed JSON (400), body too large (413), etc.
    status = err.status;
    body.error = { message: err.expose && err.message ? err.message : "Bad request", code: err.type };
  } else {
    logger.error(err);
    reportError(err, { method: req.method, path: req.originalUrl });
    if (!isProd && err instanceof Error) body.error.details = err.message;
  }

  res.status(status).json(body);
};
