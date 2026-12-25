import type { Metadata } from "next";
import type { SiteSettingsDTO, SuperAdminStatsDTO } from "@bachelornest/shared";
import { serverApi } from "@/lib/server-api";
import { formatBdt } from "@/lib/utils";
import { FeeSwitch } from "@/components/superadmin/FeeSwitch";
import { SettingsForm } from "@/components/superadmin/SettingsForm";

export const metadata: Metadata = { title: "Super admin", robots: { index: false, follow: false } };

export default async function SuperAdminPage() {
  const [stats, settings] = await Promise.all([
    serverApi<SuperAdminStatsDTO>("/super-admin/stats").then((r) => r.data),
    serverApi<SiteSettingsDTO>("/super-admin/settings").then((r) => r.data),
  ]);

  const cards: [string, string | number][] = [
    ["Revenue (all time)", formatBdt(stats.revenueBdt.total)],
    ["Revenue (30 days)", formatBdt(stats.revenueBdt.last30Days)],
    ["From ad posts", formatBdt(stats.revenueBdt.adPosts)],
    ["From contact passes", formatBdt(stats.revenueBdt.contactPasses)],
    ["Payments to check", stats.payments.pending],
    ["Active contact passes", stats.activeContactPasses],
    ["Tenants", stats.usersByRole.TENANT],
    ["Landlords", stats.usersByRole.LANDLORD],
    ["Admins", stats.usersByRole.ADMIN],
  ];

  return (
    <div className="space-y-8">
      <FeeSwitch feesEnabled={settings.feesEnabled} />

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-border bg-background p-4 shadow-card">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-1 text-2xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Prices &amp; payment numbers</h2>
        <SettingsForm settings={settings} />
      </section>
    </div>
  );
}
