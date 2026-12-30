import Link from "next/link";
import { cn, formatBdt, formatNumber } from "@/lib/utils";

type Row = { label: string; value: number; href?: string; selected?: boolean };

/** Ranked horizontal bars. Every bar has its label and value written out, so it needs no axis or tooltip. */
export function BarList({
  title,
  subtitle,
  rows,
  format = "number",
  emptyText,
  className,
}: {
  title: string;
  subtitle?: string;
  rows: Row[];
  format?: "number" | "bdt";
  emptyText: string;
  className?: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className={cn("card min-w-0 p-4 sm:p-5", className)}>
      <h3 className="font-semibold">{title}</h3>
      {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      {rows.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">{emptyText}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {rows.map((r) => (
            <li key={r.href ?? r.label}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                {r.href ? (
                  <Link
                    href={r.href}
                    scroll={false}
                    aria-current={r.selected || undefined}
                    title={r.label}
                    className={cn("truncate hover:text-brand-700 hover:underline dark:hover:text-brand-200", r.selected && "font-semibold")}
                  >
                    {r.label}
                  </Link>
                ) : (
                  <span className="truncate" title={r.label}>{r.label}</span>
                )}
                <span className="font-semibold tabular-nums">{format === "bdt" ? formatBdt(r.value) : formatNumber(r.value)}</span>
              </div>
              <div className="mt-1 h-2" aria-hidden>
                {r.value > 0 && <div className="h-full min-w-1 rounded-r-[4px] bg-chart-1" style={{ width: `${(r.value / max) * 100}%` }} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
