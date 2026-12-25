import { param } from "../../utils/params.js";
import { Router } from "express";
import { prisma } from "../../config/db.js";
import { requireAuth } from "../../middleware/auth.js";
import { ApiError } from "../../utils/ApiError.js";
import { ok } from "../../utils/response.js";
import { cardInclude, toCard } from "../listings/listings.mapper.js";

export const favoritesRouter = Router();

favoritesRouter.use(requireAuth);

favoritesRouter.get("/", async (req, res) => {
  const rows = await prisma.favorite.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: "desc" },
    include: { listing: { include: cardInclude } },
  });
  ok(res, rows.map((r) => toCard(r.listing)));
});

/** Just the ids — handy for showing filled hearts on search results. */
favoritesRouter.get("/ids", async (req, res) => {
  const rows = await prisma.favorite.findMany({ where: { userId: req.user!.id }, select: { listingId: true } });
  ok(res, rows.map((r) => r.listingId));
});

favoritesRouter.post("/:listingId", async (req, res) => {
  const listingId = param(req, "listingId");
  const exists = await prisma.listing.findUnique({ where: { id: listingId }, select: { id: true } });
  if (!exists) throw ApiError.notFound("Listing not found");

  await prisma.favorite.upsert({
    where: { userId_listingId: { userId: req.user!.id, listingId } },
    update: {},
    create: { userId: req.user!.id, listingId },
  });
  ok(res, { favorite: true });
});

favoritesRouter.delete("/:listingId", async (req, res) => {
  await prisma.favorite.deleteMany({ where: { userId: req.user!.id, listingId: param(req, "listingId") } });
  ok(res, { favorite: false });
});
