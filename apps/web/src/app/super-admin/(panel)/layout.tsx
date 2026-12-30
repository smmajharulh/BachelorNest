import type { Metadata } from "next";
import Link from "next/link";
import { Crown } from "lucide-react";
import type { SuperAdminStatsDTO } from "@bachelornest/shared";
import { requireSuperAdmin } from "@/lib/auth";
import { serverApi } from "@/lib/server-api";

/** Private pages: never in search results. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  await requireSuperAdmin();
  const stats = await serverApi<SuperAdminStatsDTO>("/super-admin/stats").then((r) => r.data).catch(() => null);
  const openPhoneRequests = stats?.openPhoneRequests ?? 0;
  const repostRequests = stats?.repostRequests ?? 0;
  const link =
    "rounded-xl px-3.5 py-2 text-muted transition-colors hover:bg-background hover:text-foreground hover:shadow-card";

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-3 pl-5">
        <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
          <Crown className="size-6 text-amber-500" aria-hidden /> Super admin
        </h1>
        <nav className="flex flex-wrap gap-1 text-sm font-medium">
          <Link href="/super-admin" className={link}>Overview &amp; fees</Link>
          <Link href="/super-admin/users" className={link}>Users &amp; admins</Link>
          <Link href="/super-admin/phone-requests" className={`${link} inline-flex items-center gap-1.5`}>
            Number changes
            {openPhoneRequests > 0 && <span className="rounded-full bg-red-600 px-1.5 text-xs font-bold text-white">{openPhoneRequests}</span>}
          </Link>
          <Link href="/admin/support" className={link}>Problems</Link>
          <Link href="/admin" className={`${link} inline-flex items-center gap-1.5`}>
            Moderation
            {repostRequests > 0 && <span title="Requests to repost" className="rounded-full bg-violet-600 px-1.5 text-xs font-bold text-white">{repostRequests}</span>}
          </Link>
          <Link href="/admin/payments" className={link}>Payments</Link>
        </nav>
      </div>
      {children}
    </div>
  );
}
