import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { AreaDTO, ListingType } from "@bachelornest/shared";
import { api } from "@/lib/api";
import { getAreas } from "@/lib/reference-data";
import { TYPE_PLURAL, TYPE_SLUGS, baseOpenGraph } from "@/lib/seo";
import { getI18n } from "@/i18n/server";
import { LandingPage } from "@/components/seo/LandingPage";

/** Finds an area (top-level or child) and its parent in the tree. */
async function findArea(slug: string) {
  const tree = await getAreas();
  for (const top of tree) {
    if (top.slug === slug) return { area: top, parent: null as AreaDTO | null, tree };
    const child = top.children?.find((c) => c.slug === slug);
    if (child) return { area: child, parent: top, tree };
  }
  return null;
}

function resolveType(typeSlug?: string): ListingType | undefined | null {
  if (!typeSlug) return undefined;
  return TYPE_SLUGS[typeSlug] ?? null; // null = invalid slug → 404
}

function texts(areaName: string, type: ListingType | undefined) {
  const what = type ? TYPE_PLURAL[type].en.toLowerCase() : "seats, rooms & flats";
  return {
    title: `Bachelor ${what} for rent in ${areaName}, Dhaka`,
    description: `Find bachelor-friendly ${what} for rent in ${areaName}, Dhaka. Browse to-let ads for students and job holders with rent, photos and owner contact — no broker fee.`,
  };
}

export async function areaMetadata(areaSlug: string, typeSlug?: string): Promise<Metadata> {
  const found = await findArea(areaSlug).catch(() => null);
  const type = resolveType(typeSlug);
  if (!found || type === null) return { title: "Not found" };
  const { title, description } = texts(found.area.name, type);
  const path = `/rent/${areaSlug}${typeSlug ? `/${typeSlug}` : ""}`;
  return { title, description, alternates: { canonical: path }, openGraph: { ...baseOpenGraph, title, description, url: path } };
}

export async function AreaPage({ areaSlug, typeSlug }: { areaSlug: string; typeSlug?: string }) {
  const [found, { locale }, counts] = await Promise.all([
    findArea(areaSlug).catch(() => null),
    getI18n(),
    api<Record<string, number>>("/seo/area-counts", { next: { revalidate: 300 } }).then((r) => r.data).catch(() => ({}) as Record<string, number>),
  ]);
  const type = resolveType(typeSlug);
  if (!found || type === null) notFound();

  const { area, parent, tree } = found;
  const bn = locale === "bn";
  const name = (a: AreaDTO) => (bn ? a.nameBn : a.name);
  const areaName = name(area);

  const heading = bn
    ? `${areaName}-এ ব্যাচেলরদের জন্য ${type ? TYPE_PLURAL[type].bn : "সিট, রুম ও ফ্ল্যাট"} ভাড়া`
    : texts(area.name, type).title;
  const intro = bn
    ? `${areaName}, ঢাকায় ছাত্র ও চাকরিজীবীদের জন্য ভাড়ার বিজ্ঞাপন দেখুন — ভাড়া, ছবি ও মালিকের যোগাযোগসহ। ছেলে/মেয়ে, বাজেট ও সুবিধা অনুযায়ী ফিল্টার করুন। কোনো দালাল ফি নেই।`
    : `Browse to-let ads in ${area.name} for students and job holders — with rent, photos and owner contact. Filter by male/female, budget and amenities. No broker fee.`;

  // Internal links: sub-areas (for a top-level area) or siblings (for a sub-area), then other top-level areas.
  const nearbyAreas = parent ? (parent.children ?? []).filter((c) => c.slug !== area.slug) : (area.children ?? []);
  const related = [
    ...(parent ? [{ href: `/rent/${parent.slug}`, label: bn ? `সব ${name(parent)}` : `All of ${parent.name}`, count: counts[parent.slug] }] : []),
    ...nearbyAreas.map((a) => ({ href: `/rent/${a.slug}${typeSlug ? `/${typeSlug}` : ""}`, label: name(a), count: counts[a.slug] })),
    ...tree.filter((a) => a.slug !== area.slug && a.slug !== parent?.slug).map((a) => ({ href: `/rent/${a.slug}`, label: name(a), count: counts[a.slug] })),
  ];

  const crumbs = [
    { href: "/", label: bn ? "হোম" : "Home" },
    ...(parent ? [{ href: `/rent/${parent.slug}`, label: name(parent) }] : []),
    { href: `/rent/${area.slug}`, label: areaName },
    ...(type ? [{ href: `/rent/${area.slug}/${typeSlug}`, label: TYPE_PLURAL[type][locale] }] : []),
  ];

  return (
    <LandingPage
      locale={locale}
      heading={heading}
      intro={intro}
      breadcrumbs={crumbs}
      query={`area=${encodeURIComponent(area.slug)}`}
      basePath={`/rent/${area.slug}`}
      type={type}
      seeAllHref={`/listings?area=${area.slug}${type ? `&type=${type}` : ""}`}
      related={related}
      placeName={areaName}
      relatedTitle={bn ? "অন্যান্য ব্লক" : parent || area.children?.length ? "Other blocks" : "Blocks"}
    />
  );
}
