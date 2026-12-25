import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.js";
import { logger } from "./lib/logger.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { router } from "./routes.js";
import { UPLOAD_ROOT } from "./lib/storage/index.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1); // correct client IPs behind a reverse proxy (rate limiting)
  app.disable("x-powered-by");

  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
  app.use(compression());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === "/api/health" } }));

  // Photos saved by the local driver (development, and images uploaded before Cloudinary). Allow the web app on another port/subdomain to embed them.
  app.use(
    "/uploads",
    (_req, res, next) => {
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      next();
    },
    express.static(UPLOAD_ROOT, { maxAge: "30d", immutable: true, index: false }),
  );

  app.use("/api", apiLimiter, router);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
