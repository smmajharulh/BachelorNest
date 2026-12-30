import type { Metadata } from "next";
import type { AdminChartsDTO, SiteSettingsDTO, SuperAdminChartsDTO, SuperAdminStatsDTO } from "@bachelornest/shared";
import { serverApi } from "@/lib/server-api";
import { formatBdt } from "@/lib/utils";
import { ActivityCharts } from "@/components/charts/ActivityCharts";
import { BarList } from "@/components/charts/BarList";
import { ChartsHeader } from "@/components/charts/ChartsHeader";
import { DailyChart } from "@/components/charts/DailyChart";
import { countingNote, parseChartDays } from "@/components/charts/range";
import { FeeSwitch } from "@/components/superadmin/FeeSwitch";
import { SettingsForm } from "@/components/superadmin/SettingsForm";

export const metadata: Metadata = { title: "Super admin", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ days?: string }> };

const GATEWAY_LABELS: Record<string, string> = { bkash: "bKash", nagad: "Nagad" };

export default async function SuperAdminPage({ searchParams }: Props) {
  const days = parseChartDays((await searchParams).days);
  const [stats, settings, money, activity] = await Promise.all([
    serverApi<SuperAdminStatsDTO>("/super-admin/stats").then((r) => r.data),
    serverApi<SiteSettingsDTO>("/super-admin/settings").then((r) => r.data),
    serverApi<SuperAdminChartsDTO>(`/super-admin/charts?days=${days}`).then((r) => r.data).catch(() => null),
    serverApi<AdminChartsDTO>(`/admin/charts?days=${days}`).then((r) => r.data).catch(() => null),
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

  const note = activity && countingNote(activity.countedSince, activity.days[0]!);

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

      {(money || activity) && (
        <section className="space-y-3">
          <ChartsHeader title="Income and growth" days={days} basePath="/super-admin" />
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {money && (
              <>
                <DailyChart
                  title="Income per day"
                  subtitle={`Last ${days} days, by the day a payment was approved`}
                  days={money.days}
                  format="bdt"
                  series={[
                    { name: "Ad posts", values: money.adPostIncome },
                    { name: "Contact passes", values: money.contactPassIncome },
                  ]}
                  emptyText="No income in this period"
                />
                <DailyChart
                  title="Total users"
                  subtitle="All accounts, at the end of each day"
                  days={money.days}
                  kind="line"
                  headline={money.totalUsers.at(-1)}
                  series={[{ name: "users", values: money.totalUsers }]}
                  emptyText="No users yet"
                />
              </>
            )}
            {activity && <ActivityCharts charts={activity} />}
            {money && (
              <BarList
                title="Income by payment method"
                subtitle={`Approved in the last ${days} days`}
                format="bdt"
                rows={money.incomeByGateway
                  .map((g) => ({ label: GATEWAY_LABELS[g.gateway] ?? g.gateway, value: g.amountBdt }))
                  .sort((a, b) => b.value - a.value)}
                emptyText="No income in this period"
              />
            )}
            <BarList
              title="Payments by result"
              subtitle="All time"
              rows={[
                { label: "Approved", value: stats.payments.approved },
                { label: "Waiting to be checked", value: stats.payments.pending },
                { label: "Rejected", value: stats.payments.rejected },
              ]}
              emptyText="No payments yet"
            />
          </div>
          {note && <p className="text-sm text-muted">{note}</p>}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Prices &amp; payment numbers</h2>
        <SettingsForm settings={settings} />
      </section>
    </div>
  );
}
