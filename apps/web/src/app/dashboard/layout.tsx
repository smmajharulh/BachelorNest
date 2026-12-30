import type { Metadata } from "next";
import { canPostAds, isStaff } from "@bachelornest/shared";
import { requireUser } from "@/lib/auth";
import { serverApi } from "@/lib/server-api";
import { DashboardNav } from "@/components/dashboard/DashboardNav";

/** Private pages: never in search results. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/dashboard");
  const unread = await serverApi<{ count: number }>("/inquiries/unread-count")
    .then((r) => r.data.count)
    .catch(() => 0);

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:py-10 md:grid-cols-[220px_1fr] md:gap-8">
      <aside className="min-w-0 md:sticky md:top-24 md:self-start">
        <DashboardNav isAdmin={isStaff(user.role)} isSuperAdmin={user.role === "SUPER_ADMIN"} canPost={canPostAds(user.role)} unread={unread} />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
