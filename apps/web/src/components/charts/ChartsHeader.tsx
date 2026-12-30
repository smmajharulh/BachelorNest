import Link from "next/link";
import { CHART_DAYS, type ChartDays } from "@bachelornest/shared";
import { cn } from "@/lib/utils";

/** Section title with the 7 / 30 / 90 day switch that applies to every chart below it. */
export function ChartsHeader({
  title,
  days,
  basePath,
  params = {},
}: {
  title: string;
  days: ChartDays;
  basePath: string;
  /** Other query params to keep. */
  params?: Record<string, string | undefined>;
}) {
  const href = (d: ChartDays) => {
    const sp = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]));
    sp.set("days", String(d));
    return `${basePath}?${sp}`;
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      <nav aria-label="Chart period" className="flex gap-1 rounded-xl border border-border bg-surface p-1 text-sm font-medium">
        {CHART_DAYS.map((d) => (
          <Link
            key={d}
            href={href(d)}
            scroll={false}
            aria-current={d === days ? "true" : undefined}
            className={cn("rounded-lg px-3 py-1", d === days ? "bg-brand text-white" : "text-muted hover:text-foreground")}
          >
            {d} days
          </Link>
        ))}
      </nav>
    </div>
  );
}
