import type { Metadata } from "next";
import Link from "next/link";
import type { AdminStatsDTO } from "@bachelornest/shared";
import { requireAdmin } from "@/lib/auth";
import { serverApi } from "@/lib/server-api";

/** Private pages: never in search results. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const stats = await serverApi<AdminStatsDTO>("/admin/stats").then((r) => r.data).catch(() => null);
  const openReports = stats?.openReports ?? 0;
  const openSupport = stats?.openSupport ?? 0;
  const repostRequests = stats?.repostRequests ?? 0;
  const pendingPayments = stats?.pendingPayments ?? 0;
  // Nav: Listings · Reports · Problems · Payments (with badges) · Users
  const link =
    "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-muted transition-colors hover:bg-background hover:text-foreground hover:shadow-card";

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-3 pl-5">
        <h1 className="text-xl font-extrabold tracking-tight">Admin</h1>
        <nav className="flex flex-wrap gap-1 text-sm font-medium">
          <Link href="/admin" className={link}>
            Listings
            {repostRequests > 0 && <span title="Requests to repost" className="rounded-full bg-violet-600 px-1.5 text-xs font-bold text-white">{repostRequests}</span>}
          </Link>
          <Link href="/admin/reports" className={link}>
            Reports
            {openReports > 0 && <span className="rounded-full bg-red-600 px-1.5 text-xs font-bold text-white">{openReports}</span>}
          </Link>
          <Link href="/admin/support" className={link}>
            Problems
            {openSupport > 0 && <span className="rounded-full bg-red-600 px-1.5 text-xs font-bold text-white">{openSupport}</span>}
          </Link>
          <Link href="/admin/payments" className={link}>
            Payments
            {pendingPayments > 0 && <span className="rounded-full bg-amber-500 px-1.5 text-xs font-bold text-white">{pendingPayments}</span>}
          </Link>
          <Link href="/admin/users" className={link}>Users</Link>
          {user.role === "SUPER_ADMIN" && (
            <Link href="/super-admin" className={`${link} text-brand-700! dark:text-brand-200!`}>Super admin →</Link>
          )}
        </nav>
      </div>
      {children}
    </div>
  );
}
