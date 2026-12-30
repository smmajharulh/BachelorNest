import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { LISTING_TYPE_LABELS, listingSearchSchema, type ListingCardDTO } from "@bachelornest/shared";
import { getCurrentUser } from "@/lib/auth";
import { viewerApi } from "@/lib/server-api";
import { formatNumber } from "@/lib/utils";
import { getAmenities, getAreas, getLandmarks } from "@/lib/reference-data";
import { fmt } from "@/i18n/dictionaries";
import { getI18n } from "@/i18n/server";
import { ListingCard } from "@/components/listings/ListingCard";
import { FilterSidebar } from "@/components/listings/FilterSidebar";
import { SortSelect } from "@/components/listings/SortSelect";
import { Pagination } from "@/components/common/Pagination";
import { Alert } from "@/components/ui/form";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const parsed = listingSearchSchema.safeParse(sp);
  const type = parsed.success && parsed.data.type ? LISTING_TYPE_LABELS[parsed.data.type].en : "Seats, rooms & flats";
  const areas = parsed.success && parsed.data.area ? await getAreas().catch(() => []) : [];
  const area = areas.flatMap((a) => [a, ...(a.children ?? [])]).find((a) => parsed.success && a.slug === parsed.data.area);
  return {
    title: `${type} for rent in ${area?.name ?? "Bashundhara R/A"}`,
    alternates: { canonical: "/listings" },
    // Filtered/paged result pages are thin duplicates of /rent/* pages — keep them out of the index.
    robots: Object.keys(sp).length ? { index: false, follow: true } : undefined,
  };
}

export default async function ListingsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const [{ t, locale }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  const parsed = listingSearchSchema.safeParse(sp);
  const query = parsed.success ? parsed.data : listingSearchSchema.parse({});

  // Re-encode the validated query for the API.
  const apiParams = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined) continue;
    if (Array.isArray(v)) v.forEach((item) => apiParams.append(k, item));
    else apiParams.set(k, String(v));
  }

  const [areas, amenities, landmarks, result] = await Promise.all([
    getAreas().catch(() => []),
    getAmenities().catch(() => []),
    getLandmarks().catch(() => []),
    viewerApi<ListingCardDTO[]>(`/listings?${apiParams}`, { cache: "no-store" }).catch(() => null),
  ]);

  const total = result?.meta?.total ?? 0;
  const filters = <FilterSidebar areas={areas} amenities={amenities} landmarks={landmarks} current={query} showGender={!!user} t={t} locale={locale} />;

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:py-10 lg:grid-cols-[280px_1fr] lg:gap-8">
      <aside className="lg:sticky lg:top-20 lg:self-start">
        <details className="lg:hidden">
          <summary className="cursor-pointer rounded-xl border border-border bg-background px-4 py-3 text-sm font-semibold shadow-card transition-colors hover:bg-surface">
            {t.search.showFilters}
          </summary>
          <div className="mt-3">{filters}</div>
        </details>
        <div className="hidden lg:block">{filters}</div>
      </aside>

      <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold tracking-tight">
            {!result ? t.search.title : total === 1 ? t.search.foundOne : fmt(t.search.found, { n: formatNumber(total, locale) })}
          </h1>
          <Suspense>
            <SortSelect value={query.sort} />
          </Suspense>
        </div>

        {!result ? (
          <Alert>{t.search.loadError}</Alert>
        ) : result.data.length === 0 ? (
          <div className="grid place-items-center gap-2 rounded-2xl border border-dashed border-border bg-surface/60 px-4 py-20 text-center">
            <span className="mb-2 grid size-16 place-items-center rounded-2xl bg-background text-brand-600 shadow-card dark:text-brand-300">
              <SearchX className="size-8" aria-hidden />
            </span>
            <p className="text-lg font-bold">{t.search.emptyTitle}</p>
            <p className="max-w-sm text-sm text-muted">{t.search.emptyText}</p>
          </div>
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {result.data.map((l) => (
                <ListingCard key={l.id} listing={l} />
              ))}
            </div>
            {result.meta && (
              <div className="mt-8">
                <Pagination meta={result.meta} basePath="/listings" params={sp} />
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
