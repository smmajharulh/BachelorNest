import { Router } from "express";
import { prisma } from "./config/db.js";
import { ok } from "./utils/response.js";
import { locationsRouter } from "./modules/locations/locations.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { usersRouter } from "./modules/users/users.routes.js";
import { listingsRouter } from "./modules/listings/listings.routes.js";
import { favoritesRouter } from "./modules/favorites/favorites.routes.js";
import { adminRouter } from "./modules/admin/admin.routes.js";
import { listingEngagementRouter } from "./modules/listings/listings.engagement.routes.js";
import { inquiriesRouter } from "./modules/inquiries/inquiries.routes.js";
import { seoRouter } from "./modules/seo/seo.routes.js";
import { settingsRouter } from "./modules/settings/settings.routes.js";
import { paymentsRouter } from "./modules/payments/payments.routes.js";
import { supportRouter } from "./modules/support/support.routes.js";
import { superAdminRouter } from "./modules/superadmin/superadmin.routes.js";

export const router = Router();

router.get("/health", async (_req, res) => {
  let db = "up";
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    db = "down";
  }
  // 503 when the database is unreachable, so Docker / uptime monitors notice.
  ok(res, { status: db === "up" ? "ok" : "degraded", db, time: new Date().toISOString() }, undefined, db === "up" ? 200 : 503);
});

router.use(locationsRouter);
router.use("/auth", authRouter);
router.use("/users", usersRouter);
router.use("/listings", listingEngagementRouter, listingsRouter);
router.use("/favorites", favoritesRouter);
router.use("/inquiries", inquiriesRouter);
router.use("/seo", seoRouter);
router.use("/admin", adminRouter);
router.use("/settings", settingsRouter);
router.use("/payments", paymentsRouter);
router.use("/support", supportRouter);
router.use("/super-admin", superAdminRouter);
