import type { AdminChartsDTO } from "@bachelornest/shared";
import { DailyChart } from "./DailyChart";

/** Daily site activity, shared by the admin and super admin dashboards. */
export function ActivityCharts({ charts }: { charts: AdminChartsDTO }) {
  const period = `Last ${charts.days.length} days`;
  return (
    <>
      <DailyChart
        title="Ad visits per day"
        subtitle={period}
        days={charts.days}
        kind="line"
        series={[{ name: "visits", values: charts.views }]}
        emptyText="No visits counted in this period"
      />
      <DailyChart
        title="New users per day"
        subtitle={period}
        days={charts.days}
        series={[
          { name: "Tenants", values: charts.newTenants },
          { name: "Landlords", values: charts.newLandlords },
        ]}
        emptyText="No new users in this period"
      />
      <DailyChart
        title="New ads per day"
        subtitle={`${period}, drafts not included`}
        days={charts.days}
        series={[{ name: "new ads", values: charts.newAds }]}
        emptyText="No new ads in this period"
      />
      <DailyChart
        title="Messages to landlords per day"
        subtitle={period}
        days={charts.days}
        series={[{ name: "messages", values: charts.messages }]}
        emptyText="No messages in this period"
      />
    </>
  );
}
