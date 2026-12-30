import type { MetadataRoute } from "next";
import { DHAKA_AREAS, LANDMARKS, type SitemapEntryDTO } from "@bachelornest/shared";
import { api } from "@/lib/api";
import { SITE_URL, TYPE_SLUGS } from "@/lib/seo";

// Regenerate at most every hour.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const url = (path: string) => `${SITE_URL}${path}`;

  const staticPages: MetadataRoute.Sitemap = [
    { url: url("/"), lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: url("/listings"), lastModified: now, changeFrequency: "hourly", priority: 0.8 },
    { url: url("/areas"), lastModified: now, changeFrequency: "daily", priority: 0.7 },
    ...["/about", "/contact", "/safety-tips", "/terms", "/privacy"].map((p) => ({ url: url(p), changeFrequency: "yearly" as const, priority: 0.3 })),
  ];

  const areaPages: MetadataRoute.Sitemap = DHAKA_AREAS.flatMap((a) => [
    { url: url(`/rent/${a.slug}`), lastModified: now, changeFrequency: "daily" as const, priority: a.parent ? 0.6 : 0.8 },
    // Type pages only for top-level areas, to avoid hundreds of thin pages.
    ...(a.parent
      ? []
      : Object.keys(TYPE_SLUGS).map((ty) => ({ url: url(`/rent/${a.slug}/${ty}`), lastModified: now, changeFrequency: "daily" as const, priority: 0.6 }))),
  ]);

  const landmarkPages: MetadataRoute.Sitemap = LANDMARKS.map((l) => ({
    url: url(`/near/${l.slug}`),
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.7,
  }));

  // Live listings from the API. If the API is down at build time, we still ship the static part.
  const listings = await api<SitemapEntryDTO[]>("/seo/sitemap", { next: { revalidate: 3600 } })
    .then((r) => r.data)
    .catch(() => []);
  const listingPages: MetadataRoute.Sitemap = listings.map((l) => ({
    url: url(`/listings/${l.slug}`),
    lastModified: new Date(l.updatedAt),
    changeFrequency: "weekly",
    priority: 0.5,
  }));

  return [...staticPages, ...areaPages, ...landmarkPages, ...listingPages];
}
