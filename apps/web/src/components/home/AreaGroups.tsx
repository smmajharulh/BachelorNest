import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import { POPULAR_AREAS } from "@bachelornest/shared";
import { api } from "@/lib/api";
import { formatNumber } from "@/lib/utils";
import { fmt } from "@/i18n/dictionaries";
import { getI18n } from "@/i18n/server";

/**
 * Bashundhara blocks, then the areas around it.
 * With `limit`, shows only that many per group (those with the most live ads first) and links to /areas for the rest.
 */
export async function AreaGroups({ limit }: { limit?: number }) {
  const [{ t, locale }, counts] = await Promise.all([
    getI18n(),
    api<Record<string, number>>("/seo/area-counts", { next: { revalidate: 300 } })
      .then((r) => r.data)
      .catch(() => ({}) as Record<string, number>),
  ]);

  return [
    { parent: "bashundhara", title: t.home.popularAreas },
    { parent: "near-bashundhara", title: t.home.nearbyAreas },
  ].map(({ parent, title }) => {
    const all = POPULAR_AREAS.filter((a) => a.parent === parent);
    const areas = limit ? [...all].sort((a, b) => (counts[b.slug] ?? 0) - (counts[a.slug] ?? 0)).slice(0, limit) : all;

    return (
      <section key={parent} id={parent} className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-14 sm:pb-16">
        <div className="flex items-end justify-between gap-4">
          <h2 className="section-title">{title}</h2>
          {areas.length < all.length && (
            <Link
              href={`/areas#${parent}`}
              aria-label={`${t.home.seeAll}: ${title}`}
              className="group inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-background px-3.5 py-1.5 text-sm font-semibold text-brand-700 shadow-card transition-colors hover:border-brand-300 hover:bg-brand-50 dark:text-brand-200 dark:hover:bg-brand-900/40"
            >
              {t.home.seeAll} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          )}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {areas.map((a) => (
            <Link
              key={a.slug}
              href={`/rent/${a.slug}`}
              className="group relative flex items-start gap-3 rounded-2xl border border-border bg-background p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card-hover dark:hover:border-brand-700"
            >
              <span className="hidden size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand group-hover:text-white sm:grid dark:bg-brand-900/40 dark:text-brand-200">
                <MapPin className="size-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-snug group-hover:text-brand-700 dark:group-hover:text-brand-200">
                  {locale === "bn" ? a.nameBn : a.name}
                </p>
                <p className="mt-0.5 text-sm text-muted">
                  {counts[a.slug]
                    ? fmt(t.home.listingsCount, { n: formatNumber(counts[a.slug]!, locale) })
                    : locale === "bn"
                      ? a.name
                      : a.nameBn}
                </p>
              </div>
              <ArrowUpRight
                className="absolute top-3 right-3 size-4 text-muted opacity-0 transition-opacity group-hover:opacity-100"
                aria-hidden
              />
            </Link>
          ))}
        </div>
      </section>
    );
  });
}
