import { Router } from "express";
import { z } from "zod";
import {
  ROLES,
  paginationSchema,
  superAdminUserUpdateSchema,
  updateSiteSettingsSchema,
  type SuperAdminUserUpdateInput,
  type UpdateSiteSettingsInput,
} from "@bachelornest/shared";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { param } from "../../utils/params.js";
import { ok } from "../../utils/response.js";
import { getSettings, updateSettings } from "../settings/settings.service.js";
import * as service from "./superadmin.service.js";

export const superAdminRouter = Router();

superAdminRouter.use(requireAuth, requireRole("SUPER_ADMIN"));

superAdminRouter.get("/stats", async (_req, res) => {
  ok(res, await service.stats());
});

superAdminRouter.get("/settings", async (_req, res) => {
  ok(res, await getSettings());
});

superAdminRouter.patch("/settings", validate({ body: updateSiteSettingsSchema }), async (_req, res) => {
  ok(res, await updateSettings(res.locals.body as UpdateSiteSettingsInput));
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
