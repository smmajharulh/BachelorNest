import { param } from "../../utils/params.js";
import { ApiError } from "../../utils/ApiError.js";
import { Router } from "express";
import { z } from "zod";
import {
  canPostAds,
  createListingSchema,
  draftListingSchema,
  listingOwnerStatusSchema,
  listingSearchSchema,
  repostRequestSchema,
  updateListingSchema,
  type CreateListingInput,
  type DraftListingInput,
  type ListingOwnerStatusInput,
  type ListingSearchQuery,
  type RepostRequestInput,
  type UpdateListingInput,
} from "@bachelornest/shared";
import { prisma } from "../../config/db.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { imageUpload } from "../../middleware/upload.js";
import { validate } from "../../middleware/validate.js";
import { created, ok } from "../../utils/response.js";
import { chartQuery, type ChartQuery } from "../analytics/analytics.query.js";
import { ownerAdViews, ownerViews } from "../analytics/analytics.service.js";
import * as images from "./listings.images.js";
import * as service from "./listings.service.js";

export const listingsRouter = Router();

// Public
listingsRouter.get("/", optionalAuth, validate({ query: listingSearchSchema }), async (req, res) => {
  const { items, meta } = await service.search(res.locals.query as ListingSearchQuery, req.user);
  ok(res, items, meta);
});

// Owner (must be before "/:slug")
listingsRouter.get("/mine", requireAuth, async (req, res) => {
  ok(res, await service.listMine(req.user!.id));
});

/** Visits per day to my ads, for the dashboard graph. */
const myViewsQuery = chartQuery.extend({ ad: z.string().max(191).optional() });
listingsRouter.get("/mine/views", requireAuth, validate({ query: myViewsQuery }), async (req, res) => {
  const q = res.locals.query as ChartQuery & { ad?: string };
  ok(res, await ownerViews(req.user!.id, q.days, q.ad));
});

/** Visits per day for each of my ads, for the charts on the ad cards. */
listingsRouter.get("/mine/views/by-ad", requireAuth, validate({ query: chartQuery }), async (req, res) => {
  ok(res, await ownerAdViews(req.user!.id, (res.locals.query as ChartQuery).days));
});

listingsRouter.get("/:id/edit", requireAuth, async (req, res) => {
  ok(res, await service.getForEdit(param(req, "id"), req.user!));
});

listingsRouter.get("/:slug", optionalAuth, async (req, res) => {
  const countView = req.get("x-no-view") === undefined;
  ok(res, await service.getBySlug(param(req, "slug"), req.user, countView));
});

/**
 * Tenants get a clear message before any form validation runs. Reads the role from the database, not the
 * 15-minute token, so someone who just switched to Landlord can post straight away.
 */
const requireAdPoster: import("express").RequestHandler = async (req, _res, next) => {
  const row = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { role: true } });
  if (!row) throw ApiError.unauthorized();
  req.user!.role = row.role;
  if (!canPostAds(req.user!.role)) {
    throw ApiError.forbidden(
      "Tenant accounts can't post ads. If you have a place to let, switch to LL (Landlord) at the top of the page.",
    );
  }
  next();
};

listingsRouter.post("/", requireAuth, requireAdPoster, validate({ body: createListingSchema }), async (req, res) => {
  created(res, await service.create(req.user!, res.locals.body as CreateListingInput));
});

// Drafts
listingsRouter.post("/drafts", requireAuth, requireAdPoster, validate({ body: draftListingSchema }), async (req, res) => {
  created(res, await service.createDraft(req.user!, res.locals.body as DraftListingInput));
});

listingsRouter.put("/:id/draft", requireAuth, validate({ body: draftListingSchema }), async (req, res) => {
  ok(res, await service.updateDraft(param(req, "id"), req.user!, res.locals.body as DraftListingInput));
});

listingsRouter.post("/:id/submit", requireAuth, requireAdPoster, validate({ body: createListingSchema }), async (req, res) => {
  ok(res, await service.submitDraft(param(req, "id"), req.user!, res.locals.body as CreateListingInput));
});

listingsRouter.patch("/:id", requireAuth, validate({ body: updateListingSchema }), async (req, res) => {
  ok(res, await service.update(param(req, "id"), req.user!, res.locals.body as UpdateListingInput));
});

listingsRouter.post(
  "/:id/status",
  requireAuth,
  validate({ body: listingOwnerStatusSchema }),
  async (req, res) => {
    const { action } = res.locals.body as ListingOwnerStatusInput;
    ok(res, await service.ownerAction(param(req, "id"), req.user!, action));
  },
);

listingsRouter.post("/:id/repost-request", requireAuth, validate({ body: repostRequestSchema }), async (req, res) => {
  ok(res, await service.requestRepost(param(req, "id"), req.user!, (res.locals.body as RepostRequestInput).message));
});

listingsRouter.delete("/:id", requireAuth, async (req, res) => {
  await service.remove(param(req, "id"), req.user!);
  ok(res, { deleted: true });
});

// Images
listingsRouter.post("/:id/images", requireAuth, imageUpload.array("images"), async (req, res) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  created(res, await images.addImages(param(req, "id"), req.user!, files));
});

listingsRouter.put(
  "/:id/images/order",
  requireAuth,
  validate({ body: z.object({ ids: z.array(z.string()).min(1) }) }),
  async (req, res) => {
    await images.reorderImages(param(req, "id"), req.user!, (res.locals.body as { ids: string[] }).ids);
    ok(res, { reordered: true });
  },
);

listingsRouter.delete("/:id/images/:imageId", requireAuth, async (req, res) => {
  await images.removeImage(param(req, "id"), param(req, "imageId"), req.user!);
  ok(res, { deleted: true });
});
