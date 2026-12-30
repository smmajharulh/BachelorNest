import { param } from "../../utils/params.js";
import { Router } from "express";
import { z } from "zod";
import {
  LISTING_STATUSES,
  PAYMENT_STATUSES,
  REPORT_STATUSES,
  moderateListingSchema,
  paginationSchema,
  resolveReportSchema,
  resolveSupportRequestSchema,
  reviewPaymentSchema,
  adminUpdateProfileSchema,
  type AdminUpdateProfileInput,
  type ModerateListingInput,
  type ReviewPaymentInput,
  type ResolveReportInput,
  type ResolveSupportRequestInput,
} from "@bachelornest/shared";
import * as reports from "../reports/reports.service.js";
import * as support from "../support/support.service.js";
import * as payments from "../payments/payments.service.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { ok } from "../../utils/response.js";
import { chartQuery, type ChartQuery } from "../analytics/analytics.query.js";
import { adminCharts } from "../analytics/analytics.service.js";
import * as service from "./admin.service.js";
import { readIdCard } from "../users/users.service.js";
import { sendPrivateImage } from "../users/users.routes.js";

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole("ADMIN", "SUPER_ADMIN"));

adminRouter.get("/stats", async (_req, res) => {
  ok(res, await service.stats());
});

adminRouter.get("/charts", validate({ query: chartQuery }), async (_req, res) => {
  ok(res, await adminCharts((res.locals.query as ChartQuery).days));
});

const listingQuery = paginationSchema.extend({ status: z.enum(LISTING_STATUSES).default("PENDING") });
adminRouter.get("/listings", validate({ query: listingQuery }), async (_req, res) => {
  const q = res.locals.query as z.infer<typeof listingQuery>;
  const { items, meta } = await service.listListings(q.status, q.page, q.limit);
  ok(res, items, meta);
});

adminRouter.patch("/listings/:id", validate({ body: moderateListingSchema }), async (req, res) => {
  ok(res, await service.moderate(req.user!.id, param(req, "id"), res.locals.body as ModerateListingInput));
});

const reportQuery = paginationSchema.extend({ status: z.enum(REPORT_STATUSES).default("OPEN") });
adminRouter.get("/reports", validate({ query: reportQuery }), async (_req, res) => {
  const q = res.locals.query as z.infer<typeof reportQuery>;
  const { items, meta } = await reports.list(q.status, q.page, q.limit);
  ok(res, items, meta);
});

adminRouter.patch("/reports/:id", validate({ body: resolveReportSchema }), async (req, res) => {
  ok(res, await reports.resolve(param(req, "id"), res.locals.body as ResolveReportInput));
});

// Contact us messages. Always PROBLEM here: phone number requests are for the super admin (/super-admin/phone-requests).
adminRouter.get("/support", validate({ query: reportQuery }), async (_req, res) => {
  const q = res.locals.query as z.infer<typeof reportQuery>;
  const { items, meta } = await support.list("PROBLEM", q.status, q.page, q.limit);
  ok(res, items, meta);
});

adminRouter.patch("/support/:id", validate({ body: resolveSupportRequestSchema }), async (req, res) => {
  ok(res, await support.resolve(req.user!, "PROBLEM", param(req, "id"), res.locals.body as ResolveSupportRequestInput));
});

const paymentQuery = paginationSchema.extend({ status: z.enum(PAYMENT_STATUSES).default("PENDING") });
adminRouter.get("/payments", validate({ query: paymentQuery }), async (_req, res) => {
  const q = res.locals.query as z.infer<typeof paymentQuery>;
  const { items, meta } = await payments.listForStaff(q.status, q.page, q.limit);
  ok(res, items, meta);
});

adminRouter.patch("/payments/:id", validate({ body: reviewPaymentSchema }), async (req, res) => {
  ok(res, await payments.review(req.user!.id, param(req, "id"), res.locals.body as ReviewPaymentInput));
});

const userQuery = paginationSchema.extend({ q: z.string().trim().optional() });
adminRouter.get("/users", validate({ query: userQuery }), async (_req, res) => {
  const q = res.locals.query as z.infer<typeof userQuery>;
  const { items, meta } = await service.listUsers(q.q, q.page, q.limit);
  ok(res, items, meta);
});

// No verifying here: only the super admin gives the blue tick (/super-admin/users/:id).
const userUpdate = z.object({ isBanned: z.boolean() });
adminRouter.patch("/users/:id", validate({ body: userUpdate }), async (req, res) => {
  ok(res, await service.updateUser(req.user!.id, param(req, "id"), res.locals.body as z.infer<typeof userUpdate>));
});

/** Staff can check a tenant's university / job ID card. */
adminRouter.get("/users/:id/id-card", async (req, res) => {
  sendPrivateImage(res, await readIdCard(param(req, "id")));
});

/** Full profile of one user (for the admin edit page). */
adminRouter.get("/users/:id", async (req, res) => {
  ok(res, await service.getUserProfile(param(req, "id")));
});

/** Edit a tenant's or landlord's profile (name, phone, email, bio, role, tenant details). */
adminRouter.patch("/users/:id/profile", validate({ body: adminUpdateProfileSchema }), async (req, res) => {
  ok(res, await service.editUserProfile(req.user!, param(req, "id"), res.locals.body as AdminUpdateProfileInput));
});

adminRouter.delete("/users/:id/avatar", async (req, res) => {
  ok(res, await service.removeUserAvatar(req.user!, param(req, "id")));
});

adminRouter.delete("/users/:id/id-card", async (req, res) => {
  ok(res, await service.removeUserIdCard(req.user!, param(req, "id")));
});
