import type { Metadata } from "next";
import Link from "next/link";
import { LISTING_STATUSES, LISTING_TYPE_LABELS, type AdminStatsDTO, type ListingCardDTO, type ListingStatus } from "@bachelornest/shared";
import { serverApi } from "@/lib/server-api";
import { cn, formatBdt, timeAgo } from "@/lib/utils";
import { ModerateButtons } from "@/components/admin/ModerateButtons";
import { Pagination } from "@/components/common/Pagination";
import { imageUrl } from "@/lib/image-url";

export const metadata: Metadata = { title: "Admin" };

type AdminListing = ListingCardDTO & { owner: { id: string; name: string; phone: string; createdAt: string } };
type Props = { searchParams: Promise<{ status?: string; page?: string }> };

export default async function AdminPage({ searchParams }: Props) {
  const sp = await searchParams;
  const status = (LISTING_STATUSES as readonly string[]).includes(sp.status ?? "") ? (sp.status as ListingStatus) : "PENDING";
  const page = Math.max(1, Number(sp.page) || 1);

  const [stats, listings] = await Promise.all([
    serverApi<AdminStatsDTO>("/admin/stats").then((r) => r.data),
    serverApi<AdminListing[]>(`/admin/listings?status=${status}&page=${page}&limit=20`),
  ]);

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
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-1 text-2xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap gap-1.5">
        {LISTING_STATUSES.filter((s) => s !== "DRAFT").map((s) => (
          <Link
            key={s}
            href={`/admin?status=${s}`}
            className={cn(
              "rounded-full border px-3 py-1 text-sm",
              s === status ? "border-brand bg-brand text-white" : "border-border hover:bg-surface",
            )}
          >
            {(s.charAt(0) + s.slice(1).toLowerCase()).replace("_", " ")} ({stats.listings[s]})
          </Link>
        ))}
      </div>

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
                {l.rejectionReason && <p className="text-sm text-red-600">Rejected: {l.rejectionReason}</p>}
              </div>
              <ModerateButtons listingId={l.id} status={l.status} />
            </li>
          ))}
        </ul>
      )}

      {listings.meta && <Pagination meta={listings.meta} basePath="/admin" params={{ status }} />}
    </div>
  );
}
