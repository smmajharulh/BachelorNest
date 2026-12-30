import { DHAKA_AREAS, LANDMARKS, LISTING_TYPE_LABELS, type ListingCardDTO } from "@bachelornest/shared";
import { api } from "@/lib/api";
import { getSiteSettings } from "@/lib/settings";
import { DEFAULT_DESCRIPTION, SERVICE_AREA, SITE_NAME, absoluteUrl } from "@/lib/seo";

// Rebuilt at most hourly.
export const revalidate = 3600;

/**
 * /llms.txt — a plain-Markdown guide to this site for AI assistants and answer engines
 * (https://llmstxt.org). Facts and prices come from live settings so answers stay correct.
 */
export async function GET() {
  const [settings, latest, counts] = await Promise.all([
    getSiteSettings(),
    api<ListingCardDTO[]>("/listings?limit=20", { next: { revalidate: 3600 } }).then((r) => r.data).catch(() => []),
    api<Record<string, number>>("/seo/area-counts", { next: { revalidate: 3600 } }).then((r) => r.data).catch(() => ({}) as Record<string, number>),
  ]);
  // A top-level area's count already includes its blocks or neighbourhoods.
  const totalLive = DHAKA_AREAS.filter((a) => !a.parent).reduce((sum, a) => sum + (counts[a.slug] ?? 0), 0);

  const cost = settings.feesEnabled
    ? `Searching is free. Tenants pay ৳${settings.passFeeBdt} for a ${settings.passDays}-day contact pass to see landlords' phone numbers and addresses. Landlords pay ৳${settings.adFeeBdt} per ad (live 30 days). Payment by bKash or Nagad. No broker fee.`
    : "Currently free for tenants and landlords. No broker fee.";

  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> ${DEFAULT_DESCRIPTION}`,
    "",
    "## Key facts",
    "",
    `- Area: ${SERVICE_AREA.name}, ${SERVICE_AREA.city} ${SERVICE_AREA.postalCode}, Bangladesh (all blocks) and nearby areas such as Kuril, Kuratoli, Vatara and Nikunja, near North South University (NSU), Independent University, Bangladesh (IUB) and American International University-Bangladesh (AIUB).`,
    "- Listing types: mess seats, rooms and flats for bachelor students and job holders, male and female.",
    `- Cost: ${cost}`,
    "- Every ad is reviewed by the BachelorNest team before it goes live; ads expire after 30 days unless renewed.",
    "- Sign-in: Google account. Languages: English and Bangla.",
    `- Live ads right now: ${totalLive}.`,
    "",
    "## Main pages",
    "",
    `- [Search all ads](${absoluteUrl("/listings")}): filter by area or block, type, budget and amenities (male/female after logging in)`,
    `- [About](${absoluteUrl("/about")}): what BachelorNest is and how it works`,
    `- [Safety tips](${absoluteUrl("/safety-tips")}): how to avoid to-let scams in Dhaka`,
    "",
    "## Rentals by area",
    "",
    ...DHAKA_AREAS.map((a) => `- [${a.name}](${absoluteUrl(`/rent/${a.slug}`)}): ${counts[a.slug] ?? 0} live ads`),
    "",
    "## Near universities",
    "",
    ...LANDMARKS.map((l) => `- [Bachelor seats & rooms near ${l.name} (${l.shortName})](${absoluteUrl(`/near/${l.slug}`)})`),
    "",
    ...(latest.length
      ? [
          "## Latest ads",
          "",
          ...latest.map((l) => `- [${l.title}](${absoluteUrl(`/listings/${l.slug}`)}): ${LISTING_TYPE_LABELS[l.type].en}, ${l.area.name}, ৳${l.rent.toLocaleString("en-US")}/month`),
          "",
        ]
      : []),
    "## Optional",
    "",
    `- [Sitemap](${absoluteUrl("/sitemap.xml")})`,
    `- [Terms of use](${absoluteUrl("/terms")})`,
    `- [Privacy policy](${absoluteUrl("/privacy")})`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
