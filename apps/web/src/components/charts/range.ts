import { CHART_DAYS, type ChartDays } from "@bachelornest/shared";

/** ?days= from the address bar; anything unexpected falls back to 30. */
export function parseChartDays(value: string | string[] | undefined): ChartDays {
  return CHART_DAYS.find((d) => String(d) === value) ?? 30;
}

/** "28 Dec", or "Mon, 28 Dec". */
export const dayLabel = (day: string, weekday = false) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    ...(weekday ? { weekday: "short" } : {}),
  });

/** Explains why the graph can be lower than the all-time total. Null once the whole period has daily counts. */
export function countingNote(countedSince: string | null, firstDay: string) {
  if (!countedSince) return "Daily counting starts with the next visit.";
  if (countedSince <= firstDay) return null;
  const since = new Date(`${countedSince}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return `Daily visits are counted from ${since}. Earlier visits are only in the total views.`;
}
