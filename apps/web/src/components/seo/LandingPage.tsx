import Link from "next/link";
import { ArrowRight, SearchX } from "lucide-react";
import { LISTING_TYPES, type ListingCardDTO, type ListingType } from "@bachelornest/shared";
import { viewerApi } from "@/lib/server-api";
import { cn, formatNumber } from "@/lib/utils";
import { SITE_URL, TYPE_PLURAL, TYPE_SLUG_OF } from "@/lib/seo";
import { getSiteSettings } from "@/lib/settings";
import { formatBdt } from "@/lib/utils";
import { landingFaqs, rentStats } from "./landing-faq";
import type { Locale } from "@/i18n/dictionaries";
import { ListingCard } from "@/components/listings/ListingCard";
import { JsonLd } from "./JsonLd";

type Chip = { href: string; label: string; count?: number; active?: boolean };

/**
 * Shared layout for SEO landing pages (/rent/[area], /rent/[area]/[type], /near/[landmark]).
 * Shows real listings plus rich internal links so search engines can crawl every area.
 */
export async function LandingPage({
  locale,
  heading,
  intro,
  breadcrumbs,
  query,
  basePath,
  type,
  seeAllHref,
  related,
  relatedTitle,
  placeName,
}: {
  locale: Locale;
  heading: string;
  intro: string;
  breadcrumbs: { href: string; label: string }[];
  /** Query string for GET /listings, e.g. "area=mirpur" */
  query: string;
  /** For type tabs, e.g. "/rent/mirpur" → "/rent/mirpur/seat". Omit to hide tabs. */
  basePath?: string;
  type?: ListingType;
  seeAllHref: string;
  related: Chip[];
  relatedTitle: string;
  /** The place in plain words, for the facts and FAQ ("Bashundhara Block C", "NSU"). */
  placeName: string;
}) {
  const result = await viewerApi<ListingCardDTO[]>(`/listings?${query}${type ? `&type=${type}` : ""}&limit=12`, {
    next: { revalidate: 120 },
  }).catch(() => null);
  const listings = result?.data ?? [];
  const total = result?.meta?.total ?? 0;
  const bn = locale === "bn";
  const settings = await getSiteSettings();
  const stats = rentStats(listings);
  const faqs = landingFaqs({ locale, place: placeName, total, stats, settings });

  // Structured data: breadcrumbs + the visible listings + FAQ.
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((b, i) => ({ "@type": "ListItem", position: i + 1, name: b.label, item: `${SITE_URL}${b.href}` })),
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      numberOfItems: total,
      itemListElement: listings.map((l, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/listings/${l.slug}`, name: l.title })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      inLanguage: bn ? "bn-BD" : "en-BD",
      mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:py-10">
      <JsonLd data={jsonLd} />

      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        {breadcrumbs.map((b, i) => (
          <span key={b.href}>
            {i > 0 && " / "}
            {i === breadcrumbs.length - 1 ? <span className="font-medium text-foreground">{b.label}</span> : <Link href={b.href} className="font-medium transition-colors hover:text-brand-700 dark:hover:text-brand-200">{b.label}</Link>}
          </span>
        ))}
      </nav>

      <header className="max-w-3xl">
        <h1 className="text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl">{heading}</h1>
        <p className="mt-4 leading-relaxed text-muted sm:text-lg">{intro}</p>
      </header>

      {/* Key facts in plain sentences — easy for people, search snippets and AI answers to quote. */}
      <dl className="grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="card p-4">
          <dt className="text-xs text-muted">{bn ? "লাইভ বিজ্ঞাপন" : "Live ads"}</dt>
          <dd className="mt-1 text-2xl font-extrabold tracking-tight text-brand-700 dark:text-brand-300">{formatNumber(total, locale)}</dd>
        </div>
        {stats && (
          <>
            <div className="card p-4">
              <dt className="text-xs text-muted">{bn ? "মাসিক ভাড়া" : "Monthly rent"}</dt>
              <dd className="mt-1 text-lg font-extrabold tracking-tight">{formatBdt(stats.min, locale)} – {formatBdt(stats.max, locale)}</dd>
            </div>
            <div className="card p-4">
              <dt className="text-xs text-muted">{bn ? "মাঝামাঝি ভাড়া" : "Median rent"}</dt>
              <dd className="mt-1 text-lg font-extrabold tracking-tight">{formatBdt(stats.median, locale)}</dd>
            </div>
          </>
        )}
      </dl>

      {basePath && (
        <div className="flex flex-wrap gap-2">
          <Link href={basePath} className={tab(!type)}>{bn ? "সব" : "All"}</Link>
          {LISTING_TYPES.map((ty) => (
            <Link key={ty} href={`${basePath}/${TYPE_SLUG_OF[ty]}`} className={tab(type === ty)}>
              {TYPE_PLURAL[ty][locale]}
            </Link>
          ))}
        </div>
      )}

      {listings.length === 0 ? (
        <div className="grid place-items-center gap-2 rounded-2xl border border-dashed border-border bg-surface/60 px-4 py-16 text-center">
          <span className="mb-2 grid size-16 place-items-center rounded-2xl bg-background text-brand-600 shadow-card dark:text-brand-300">
            <SearchX className="size-8" aria-hidden />
          </span>
          <p className="text-lg font-bold">{bn ? "এই মুহূর্তে কোনো বিজ্ঞাপন নেই" : "No live ads here right now"}</p>
          <p className="text-sm text-muted">
            {bn ? "নতুন বিজ্ঞাপন প্রতিদিন আসছে। আশেপাশের এলাকাগুলোও দেখুন।" : "New ads arrive every day. Try a nearby area below."}
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
          {total > listings.length && (
            <div className="text-center">
              <Link href={seeAllHref} className="inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 font-semibold text-white shadow-brand transition-all hover:-translate-y-px hover:bg-brand-700">
                {bn ? `সব ${formatNumber(total, locale)}টি দেখুন` : `See all ${total} with filters`} <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          )}
        </>
      )}

      <section className="max-w-3xl">
        <h2 className="section-title">{bn ? "সাধারণ প্রশ্ন" : "Frequently asked questions"}</h2>
        <div className="card mt-5 divide-y divide-border overflow-hidden">
          {faqs.map((f) => (
            <details key={f.q} className="group p-5 transition-colors open:bg-surface/40" open>
              <summary className="cursor-pointer font-semibold transition-colors hover:text-brand-700 dark:hover:text-brand-200">{f.q}</summary>
              <p className="mt-2 leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {related.length > 0 && (
        <section>
          <h2 className="text-xl font-bold">{relatedTitle}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {related.map((c) => (
              <Link key={c.href} href={c.href} className={cn("rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors hover:border-brand hover:text-brand-700 dark:hover:text-brand-200", c.active ? "border-brand bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100" : "border-border bg-background shadow-card")}>
                {c.label}
                {c.count ? <span className="ml-1 text-muted">({formatNumber(c.count, locale)})</span> : null}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function tab(active: boolean) {
  return cn("rounded-full border px-4 py-2 text-sm font-semibold transition-all", active ? "border-brand bg-brand text-white shadow-brand" : "border-border bg-background shadow-card hover:border-brand-300 hover:text-brand-700 dark:hover:text-brand-200");
}
