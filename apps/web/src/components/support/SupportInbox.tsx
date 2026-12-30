import Link from "next/link";
import { REPORT_STATUSES, type ReportStatus, type SupportRequestDTO } from "@bachelornest/shared";
import { serverApi } from "@/lib/server-api";
import { cn, timeAgo } from "@/lib/utils";
import { Pagination } from "@/components/common/Pagination";
import { SupportActions } from "./SupportActions";

/** Contact us messages for staff. The API decides which kind each endpoint returns. */
export async function SupportInbox({
  endpoint,
  empty,
  searchParams,
}: {
  /** Also the page's own path. */
  endpoint: "/admin/support" | "/super-admin/phone-requests";
  empty: string;
  searchParams: { status?: string; page?: string };
}) {
  const status = (REPORT_STATUSES as readonly string[]).includes(searchParams.status ?? "") ? (searchParams.status as ReportStatus) : "OPEN";
  const page = Math.max(1, Number(searchParams.page) || 1);
  const { data, meta } = await serverApi<SupportRequestDTO[]>(`${endpoint}?status=${status}&page=${page}&limit=20`);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5">
        {REPORT_STATUSES.map((s) => (
          <Link
            key={s}
            href={`${endpoint}?status=${s}`}
            className={cn("rounded-full border px-3 py-1 text-sm", s === status ? "border-brand bg-brand text-white" : "border-border hover:bg-surface")}
          >
            {s.charAt(0) + s.slice(1).toLowerCase()}
          </Link>
        ))}
      </div>

      {data.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-surface/60 px-4 py-16 text-center text-muted">
          {status === "OPEN" ? empty : "Nothing here."}
        </p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-background shadow-card">
          {data.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="flex flex-wrap items-center gap-x-2 text-sm">
                  <Link href={`/admin/users/${r.user.id}`} className="font-semibold hover:text-brand-700 dark:hover:text-brand-200">
                    {r.user.name}
                  </Link>
                  <span className="text-muted">
                    {r.user.phone} · {r.user.role.charAt(0) + r.user.role.slice(1).toLowerCase().replace("_", " ")} · {timeAgo(r.createdAt)}
                  </span>
                </p>
                {r.type === "PHONE_CHANGE" && (
                  <p className="text-lg font-bold">
                    <span className="text-muted">{r.oldPhone}</span> → {r.newPhone}
                  </p>
                )}
                {r.message && <p className="rounded-lg bg-surface p-3 text-sm break-words whitespace-pre-line">{r.message}</p>}
              </div>
              {r.status === "OPEN" && (
                <SupportActions
                  endpoint={endpoint}
                  id={r.id}
                  resolveLabel={r.type === "PHONE_CHANGE" ? "Approve & change" : "Resolved"}
                  confirmText={r.type === "PHONE_CHANGE" ? `Change ${r.user.name}'s number to ${r.newPhone}?` : undefined}
                />
              )}
            </li>
          ))}
        </ul>
      )}

      {meta && <Pagination meta={meta} basePath={endpoint} params={{ status }} />}
    </div>
  );
}
