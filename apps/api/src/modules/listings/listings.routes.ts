import { param } from "../../utils/params.js";
import { ApiError } from "../../utils/ApiError.js";
import { Router } from "express";
import { z } from "zod";
import {
  canPostAds,
  createListingSchema,
  listingOwnerStatusSchema,
  listingSearchSchema,
  updateListingSchema,
  type CreateListingInput,
  type ListingOwnerStatusInput,
  type ListingSearchQuery,
  type UpdateListingInput,
} from "@bachelornest/shared";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { imageUpload } from "../../middleware/upload.js";
import { validate } from "../../middleware/validate.js";
import { created, ok } from "../../utils/response.js";
import * as images from "./listings.images.js";
import * as service from "./listings.service.js";

export const listingsRouter = Router();

// Public
listingsRouter.get("/", validate({ query: listingSearchSchema }), async (_req, res) => {
  const { items, meta } = await service.search(res.locals.query as ListingSearchQuery);
  ok(res, items, meta);
});

// Owner (must be before "/:slug")
listingsRouter.get("/mine", requireAuth, async (req, res) => {
  ok(res, await service.listMine(req.user!.id));
});

listingsRouter.get("/:id/edit", requireAuth, async (req, res) => {
  ok(res, await service.getForEdit(param(req, "id"), req.user!));
});

listingsRouter.get("/:slug", optionalAuth, async (req, res) => {
  ok(res, await service.getBySlug(param(req, "slug"), req.user));
});

/** Tenants get a clear message before any form validation runs. */
const requireAdPoster: import("express").RequestHandler = (req, _res, next) => {
  if (!canPostAds(req.user!.role)) {
    throw ApiError.forbidden(
      "Tenant accounts can't post ads. If you have a place to let, switch your account to Landlord in your profile.",
    );
  }
  next();
};

listingsRouter.post("/", requireAuth, requireAdPoster, validate({ body: createListingSchema }), async (req, res) => {
  created(res, await service.create(req.user!, res.locals.body as CreateListingInput));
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
