import { Router } from "express";
import { z } from "zod";
import {
  REPORT_STATUSES,
  ROLES,
  paginationSchema,
  resolveSupportRequestSchema,
  superAdminUserUpdateSchema,
  updateSiteSettingsSchema,
  type ResolveSupportRequestInput,
  type SuperAdminUserUpdateInput,
  type UpdateSiteSettingsInput,
} from "@bachelornest/shared";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { param } from "../../utils/params.js";
import { ok } from "../../utils/response.js";
import { getSettings, updateSettings } from "../settings/settings.service.js";
import * as support from "../support/support.service.js";
import { chartQuery, type ChartQuery } from "../analytics/analytics.query.js";
import { superAdminCharts } from "../analytics/analytics.service.js";
import * as service from "./superadmin.service.js";

export const superAdminRouter = Router();

superAdminRouter.use(requireAuth, requireRole("SUPER_ADMIN"));

superAdminRouter.get("/stats", async (_req, res) => {
  ok(res, await service.stats());
});

superAdminRouter.get("/charts", validate({ query: chartQuery }), async (_req, res) => {
  ok(res, await superAdminCharts((res.locals.query as ChartQuery).days));
});

superAdminRouter.get("/settings", async (_req, res) => {
  ok(res, await getSettings());
});

superAdminRouter.patch("/settings", validate({ body: updateSiteSettingsSchema }), async (_req, res) => {
  ok(res, await updateSettings(res.locals.body as UpdateSiteSettingsInput));
});

/** Requests to change a phone number, from the Contact us page. */
const phoneRequestQuery = paginationSchema.extend({ status: z.enum(REPORT_STATUSES).default("OPEN") });
superAdminRouter.get("/phone-requests", validate({ query: phoneRequestQuery }), async (_req, res) => {
  const q = res.locals.query as z.infer<typeof phoneRequestQuery>;
  const { items, meta } = await support.list("PHONE_CHANGE", q.status, q.page, q.limit);
  ok(res, items, meta);
});

superAdminRouter.patch("/phone-requests/:id", validate({ body: resolveSupportRequestSchema }), async (req, res) => {
  ok(res, await support.resolve(req.user!, "PHONE_CHANGE", param(req, "id"), res.locals.body as ResolveSupportRequestInput));
});

const userQuery = paginationSchema.extend({
  q: z.string().trim().optional(),
  role: z.enum(ROLES).optional(),
});
superAdminRouter.get("/users", validate({ query: userQuery }), async (_req, res) => {
  const q = res.locals.query as z.infer<typeof userQuery>;
  const { items, meta } = await service.listUsers(q.q, q.role, q.page, q.limit);
  ok(res, items, meta);
});

superAdminRouter.patch("/users/:id", validate({ body: superAdminUserUpdateSchema }), async (req, res) => {
  ok(res, await service.updateUser(req.user!.id, param(req, "id"), res.locals.body as SuperAdminUserUpdateInput));
});

/** Deletes an account for good, with its ads, messages and photos. */
superAdminRouter.delete("/users/:id", async (req, res) => {
  await service.deleteUser(req.user!.id, param(req, "id"));
  ok(res, { deleted: true });
});
