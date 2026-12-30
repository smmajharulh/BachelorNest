import { Router } from "express";
import type { SitemapEntryDTO } from "@bachelornest/shared";
import { prisma } from "../../config/db.js";
import { ok } from "../../utils/response.js";

/** Public, cache-friendly data for SEO pages. Mounted at /seo. */
export const seoRouter = Router();

const activeWhere = () => ({
  status: "ACTIVE" as const,
  OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
});

/** Every live listing slug, for sitemap.xml. */
seoRouter.get("/sitemap", async (_req, res) => {
  const rows = await prisma.listing.findMany({
    where: activeWhere(),
    select: { slug: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
    take: 45_000, // sitemap files are limited to 50k URLs
  });
  const data: SitemapEntryDTO[] = rows.map((r) => ({ slug: r.slug, updatedAt: r.updatedAt.toISOString() }));
  res.set("Cache-Control", "public, max-age=600");
  ok(res, data);
});

/**
 * Live listing counts per area, rolled up to top-level areas.
 * Returns { "mirpur": 12, "mirpur-10": 4, ... }.
 */
seoRouter.get("/area-counts", async (_req, res) => {
  const [areas, grouped] = await Promise.all([
    prisma.area.findMany({ select: { id: true, slug: true, parentId: true } }),
    prisma.listing.groupBy({ by: ["areaId"], where: activeWhere(), _count: { _all: true } }),
  ]);
  const byId = new Map(areas.map((a) => [a.id, a]));
  const counts: Record<string, number> = {};
  for (const g of grouped) {
    const area = g.areaId === null ? undefined : byId.get(g.areaId);
    if (!area) continue;
    counts[area.slug] = (counts[area.slug] ?? 0) + g._count._all;
    const parent = area.parentId ? byId.get(area.parentId) : undefined;
    if (parent) counts[parent.slug] = (counts[parent.slug] ?? 0) + g._count._all;
  }
  res.set("Cache-Control", "public, max-age=300");
  ok(res, counts);
});
