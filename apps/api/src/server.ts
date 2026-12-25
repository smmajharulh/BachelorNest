import { env } from "./config/env.js";
import { flushErrors, reportError } from "./lib/sentry.js";
import { prisma } from "./config/db.js";
import { logger } from "./lib/logger.js";
import { createApp } from "./app.js";
import { activeDriver, pingCloudinary } from "./lib/storage/index.js";
import { expireOldListings } from "./modules/listings/listings.service.js";

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info(`🏠 BachelorNest API running on port ${env.PORT} (${env.NODE_ENV})`);
  logger.info(`🖼️  Photo storage: ${activeDriver.name}`);
  // Catch wrong Cloudinary keys at startup instead of at a landlord's first upload.
  if (activeDriver.name === "CLOUDINARY") {
    pingCloudinary().catch((err) => {
      logger.error({ err }, "Cloudinary is not reachable or the keys are wrong — photo uploads will fail");
      reportError(err, { check: "cloudinary" });
    });
  }
});

// Hourly housekeeping (and once at startup): 30-day ad expiry.
async function runJobs() {
  try {
    const { dated, expired } = await expireOldListings();
    if (dated) logger.info(`Gave ${dated} live listing(s) without an expiry date a 30-day expiry`);
    if (expired) logger.info(`Expired ${expired} listing(s)`);
  } catch (err) {
    logger.warn({ err }, "Listing expiry job failed");
    reportError(err, { job: "expireOldListings" });
  }
}
void runJobs();
const jobTimer = setInterval(runJobs, 60 * 60_000);

let shuttingDown = false;
async function shutdown(signal: string, exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`${signal} received, shutting down...`);
  clearInterval(jobTimer);

  // Don't hang forever on keep-alive connections during a deploy.
  setTimeout(() => process.exit(exitCode || 1), 10_000).unref();

  server.close(async () => {
    await prisma.$disconnect().catch(() => {});
    await flushErrors();
    process.exit(exitCode);
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "Unhandled promise rejection");
  reportError(reason);
});
process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "Uncaught exception — restarting");
  reportError(err);
  void shutdown("uncaughtException", 1);
});
