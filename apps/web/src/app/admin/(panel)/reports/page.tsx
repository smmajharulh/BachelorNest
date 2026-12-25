import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { REPORT_REASON_LABELS, REPORT_STATUSES, type ReportDTO, type ReportStatus } from "@bachelornest/shared";
import { serverApi } from "@/lib/server-api";
import { cn, timeAgo } from "@/lib/utils";
import { ReportActions } from "@/components/admin/ReportActions";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Pagination } from "@/components/common/Pagination";

export const metadata: Metadata = { title: "Admin · Reports" };

type Props = { searchParams: Promise<{ status?: string; page?: string }> };

export default async function AdminReportsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const status = (REPORT_STATUSES as readonly string[]).includes(sp.status ?? "") ? (sp.status as ReportStatus) : "OPEN";
  const page = Math.max(1, Number(sp.page) || 1);
  const reports = await serverApi<ReportDTO[]>(`/admin/reports?status=${status}&page=${page}&limit=20`);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5">
        {REPORT_STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/reports?status=${s}`}
            className={cn("rounded-full border px-3 py-1 text-sm", s === status ? "border-brand bg-brand text-white" : "border-border hover:bg-surface")}
          >
            {s.charAt(0) + s.slice(1).toLowerCase()}
          </Link>
        ))}
      </div>

      {reports.data.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-surface/60 px-4 py-16 text-center text-muted">
          {status === "OPEN" ? "🎉 No open reports." : "Nothing here."}
        </p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-background shadow-card">
          {reports.data.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-900/50 dark:text-red-200">
                    {REPORT_REASON_LABELS[r.reason].en}
                  </span>
                  {r.openReportsForListing > 1 && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                      <AlertTriangle className="size-3.5" aria-hidden /> {r.openReportsForListing} open reports on this ad
                    </span>
                  )}
                  <span className="text-xs text-muted">{timeAgo(r.createdAt)}</span>
                </div>
                <p className="flex flex-wrap items-center gap-2">
                  <Link href={`/listings/${r.listing.slug}`} target="_blank" className="font-semibold hover:text-brand-700">
                    {r.listing.title}
                  </Link>
                  <StatusBadge status={r.listing.status} />
                </p>
                <p className="text-sm text-muted">
                  Owner: {r.listing.owner.name} · Reported by: {r.reporter.name}
                </p>
                {r.details && <p className="rounded-lg bg-surface p-2 text-sm">“{r.details}”</p>}
              </div>
              {r.status === "OPEN" && <ReportActions reportId={r.id} />}
            </li>
          ))}
        </ul>
      )}

      {reports.meta && <Pagination meta={reports.meta} basePath="/admin/reports" params={{ status }} />}
    </div>
  );
}
