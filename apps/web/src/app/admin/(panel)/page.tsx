import type { Metadata } from "next";
import Link from "next/link";
import { LISTING_STATUSES, LISTING_TYPE_LABELS, REPORT_REASON_LABELS, type AdminChartsDTO, type AdminStatsDTO, type ListingCardDTO, type ListingStatus } from "@bachelornest/shared";
import { serverApi } from "@/lib/server-api";
import { cn, formatBdt, timeAgo } from "@/lib/utils";
import { ActivityCharts } from "@/components/charts/ActivityCharts";
import { BarList } from "@/components/charts/BarList";
import { ChartsHeader } from "@/components/charts/ChartsHeader";
import { countingNote, parseChartDays } from "@/components/charts/range";
import { ModerateButtons } from "@/components/admin/ModerateButtons";
import { Pagination } from "@/components/common/Pagination";
import { imageUrl } from "@/lib/image-url";

export const metadata: Metadata = { title: "Admin" };

type AdminListing = ListingCardDTO & { owner: { id: string; name: string; phone: string; createdAt: string } };
/** "AWAITING_PAYMENT" → "Awaiting payment" */
const enumLabel = (s: string) => (s.charAt(0) + s.slice(1).toLowerCase()).replaceAll("_", " ");

type Props = { searchParams: Promise<{ status?: string; page?: string; days?: string }> };

export default async function AdminPage({ searchParams }: Props) {
  const sp = await searchParams;
  const status = (LISTING_STATUSES as readonly string[]).includes(sp.status ?? "") ? (sp.status as ListingStatus) : "PENDING";
  const page = Math.max(1, Number(sp.page) || 1);

  const days = parseChartDays(sp.days);

  const [stats, listings, charts] = await Promise.all([
    serverApi<AdminStatsDTO>("/admin/stats").then((r) => r.data),
    serverApi<AdminListing[]>(`/admin/listings?status=${status}&page=${page}&limit=20`),
    // The review queue must still open if the charts fail.
    serverApi<AdminChartsDTO>(`/admin/charts?days=${days}`).then((r) => r.data).catch(() => null),
  ]);

  const note = charts && countingNote(charts.countedSince, charts.days[0]!);

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          ["Users", stats.users],
          ["New users (7d)", stats.newUsersLast7Days],
          ["Live ads", stats.listings.ACTIVE],
          ["Waiting review", stats.listings.PENDING],
          ["Open reports", stats.openReports],
          ["Payments to check", stats.pendingPayments],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-border bg-background p-4 shadow-card">
            <dt className="text-sm text-muted">
              {label === "Waiting review" ? <Link href="#ads" className="hover:underline">{label} ↓</Link> : label}
            </dt>
            <dd className="mt-1 text-2xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      {charts && (
        <section className="space-y-3">
          <ChartsHeader title="Site activity" days={days} basePath="/admin" params={{ status: sp.status && status }} />
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <ActivityCharts charts={charts} />
            <BarList
              title="Most visited ads"
              subtitle={`Visits in the last ${days} days`}
              rows={charts.topAds.map((a) => ({ label: a.title, value: a.views, href: `/listings/${a.slug}` }))}
              emptyText="No visits counted in this period"
            />
            <BarList
              title="Reports by reason"
              subtitle={`Received in the last ${days} days`}
              rows={charts.reportsByReason
                .map((r) => ({ label: REPORT_REASON_LABELS[r.reason].en, value: r.count }))
                .sort((a, b) => b.value - a.value)}
              emptyText="No reports in this period"
            />
            <BarList
              title="Live ads by area"
              subtitle="Right now, top 6 areas"
              rows={charts.topAreas.map((a) => ({ label: a.name, value: a.count }))}
              emptyText="No live ads"
            />
            <BarList
              title="Live ads by type"
              subtitle="Right now"
              rows={charts.liveAdsByType
                .map((t) => ({ label: LISTING_TYPE_LABELS[t.type].en, value: t.count }))
                .sort((a, b) => b.value - a.value)}
              emptyText="No live ads"
            />
          </div>
          {note && <p className="text-sm text-muted">{note}</p>}
        </section>
      )}

      <h2 id="ads" className="scroll-mt-24 pt-2 text-lg font-semibold">Review ads</h2>
      <div className="flex flex-wrap gap-1.5">
        {LISTING_STATUSES.filter((s) => s !== "DRAFT").map((s) => (
          <Link
            key={s}
            href={`/admin?status=${s}&days=${days}#ads`}
            className={cn(
              "rounded-full border px-3 py-1 text-sm",
              s === status ? "border-brand bg-brand text-white" : "border-border hover:bg-surface",
            )}
          >
            {enumLabel(s)} ({stats.listings[s]})
          </Link>
        ))}
      </div>

      {stats.repostRequests > 0 && status !== "ARCHIVED" && (
        <Link
          href={`/admin?status=ARCHIVED&days=${days}#ads`}
          className="block rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-medium text-violet-800 transition-colors hover:bg-violet-100 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-200"
        >
          {stats.repostRequests} landlord request{stats.repostRequests > 1 ? "s" : ""} to repost an archived ad → review
        </Link>
      )}

      {listings.data.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-surface/60 px-4 py-16 text-center text-muted">
          {status === "PENDING" ? "🎉 Review queue is empty." : "Nothing here."}
        </p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-background shadow-card">
          {listings.data.map((l) => (
            <li key={l.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="size-20 shrink-0 overflow-hidden rounded-lg bg-surface">
                {l.coverUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imageUrl(l.coverUrl, 240)} alt="" className="size-full object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/listings/${l.slug}`} target="_blank" className="font-semibold hover:text-brand-700">
                  {l.title}
                </Link>
                <p className="text-sm text-muted">
                  {LISTING_TYPE_LABELS[l.type].en} · {l.area.name} · {formatBdt(l.rent)} · submitted {timeAgo(l.createdAt)}
                </p>
                <p className="text-sm text-muted">
                  By {l.owner.name} ({l.owner.phone}) · joined {timeAgo(l.owner.createdAt)}
                </p>
                {!l.archive && l.rejectionReason && <p className="text-sm text-red-600">Rejected: {l.rejectionReason}</p>}
                {l.archive && (
                  <div className="mt-1 space-y-1 text-sm">
                    <p className="text-muted">
                      Archived{l.archive.archivedAt && ` ${timeAgo(l.archive.archivedAt)}`}: {l.archive.reason}
                    </p>
                    {l.archive.requestedAt && (
                      <p className="rounded-lg bg-violet-50 px-3 py-2 text-violet-900 dark:bg-violet-950/40 dark:text-violet-100">
                        <span className="font-semibold">Asked to repost {timeAgo(l.archive.requestedAt)}:</span> {l.archive.requestMessage}
                      </p>
                    )}
                    {l.archive.declineReason && <p className="text-red-600">Last request declined: {l.archive.declineReason}</p>}
                  </div>
                )}
              </div>
              <ModerateButtons listingId={l.id} status={l.status} repostRequested={!!l.archive?.requestedAt} />
            </li>
          ))}
        </ul>
      )}

      {listings.meta && <Pagination meta={listings.meta} basePath="/admin" params={{ status, days: String(days) }} hash="#ads" />}
    </div>
  );
}
