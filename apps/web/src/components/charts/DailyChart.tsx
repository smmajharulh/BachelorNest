"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn, formatBdt, formatNumber } from "@/lib/utils";

type Series = { name: string; values: number[] };
type Props = {
  /** What the chart shows; also names it for screen readers. */
  title: string;
  subtitle?: string;
  /** "2026-12-28", oldest first. */
  days: string[];
  /** One or two series. Two are stacked. */
  series: Series[];
  /** Lines suit running levels and visits; columns suit countable events. */
  kind?: "line" | "columns";
  format?: "number" | "bdt";
  /** The headline figure. Defaults to the sum of all values. */
  headline?: number;
  /** Shown over the plot when every value is 0. */
  emptyText: string;
  className?: string;
};

const FILL = ["bg-chart-1", "bg-chart-2"];

const dayLabel = (day: string, weekday = false) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    ...(weekday ? { weekday: "short" } : {}),
  });

/** A round axis top and step (whole numbers), at least 4 so tiny counts don't fill the chart. */
function axis(max: number) {
  const raw = Math.max(max, 4) / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw)!);
  const top = Math.ceil(Math.max(max, 4) / step) * step;
  return { top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) };
}

/** Daily numbers as a line or as columns, with a tooltip (mouse, touch, arrow keys) and a table view. */
export function DailyChart({
  title,
  subtitle,
  days,
  series,
  kind = "columns",
  format = "number",
  headline,
  emptyText,
  className,
}: Props) {
  const [active, setActive] = useState<number | null>(null);
  const show = (n: number) => (format === "bdt" ? formatBdt(n) : formatNumber(n));
  const tick = (n: number) => (n >= 10_000 ? `${n / 1000}K` : formatNumber(n));

  const n = days.length;
  const totals = days.map((_, i) => series.reduce((sum, s) => sum + s.values[i]!, 0));
  const { top, ticks } = axis(Math.max(...totals));
  const empty = totals.every((v) => v === 0);
  const x = (i: number) => ((i + 0.5) / n) * 100;
  const y = (v: number) => 100 - (v / top) * 100;
  const labelEvery = Math.ceil(n / 5);

  const onPointer = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setActive(Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * n))));
  };
  const onKey = (e: KeyboardEvent) => {
    const from = active ?? n - 1;
    const next = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: n - 1 }[e.key];
    if (e.key === "Escape") setActive(null);
    if (next === undefined) return;
    e.preventDefault();
    setActive(Math.min(n - 1, Math.max(0, next)));
  };

  const line = totals.map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join(" ");

  return (
    <section className={cn("card min-w-0 p-4 sm:p-5", className)}>
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-1 text-2xl font-bold">{show(headline ?? totals.reduce((a, b) => a + b, 0))}</p>
      {subtitle && <p className="text-sm text-muted">{subtitle}</p>}

      {series.length > 1 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
          {series.map((s, i) => (
            <li key={s.name} className="flex items-center gap-1.5">
              <span className={cn("size-2.5 rounded-sm", FILL[i])} aria-hidden /> {s.name}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-5 flex">
        <div className="relative h-44 w-10 shrink-0 text-xs text-muted tabular-nums" aria-hidden>
          {ticks.map((t) => (
            <span key={t} className="absolute right-2 -translate-y-1/2" style={{ top: `${y(t)}%` }}>
              {tick(t)}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1 pr-3">
          <div
            className="relative h-44 touch-pan-y rounded-sm outline-offset-4"
            role="group"
            tabIndex={0}
            aria-label={`${title}, daily chart. Use the left and right arrow keys to read each day.`}
            onPointerMove={onPointer}
            onPointerDown={onPointer}
            onPointerLeave={() => setActive(null)}
            onFocus={(e) => e.currentTarget.matches(":focus-visible") && setActive(n - 1)}
            onBlur={() => setActive(null)}
            onKeyDown={onKey}
          >
            {ticks.map((t) => (
              <span
                key={t}
                className={cn("absolute inset-x-0 h-px", t === 0 ? "bg-muted/50" : "bg-border")}
                style={{ top: `${y(t)}%` }}
                aria-hidden
              />
            ))}

            {kind === "line" ? (
              <>
                {active !== null && (
                  <span className="absolute inset-y-0 w-px bg-muted/60" style={{ left: `${x(active)}%` }} aria-hidden />
                )}
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
                  <path d={`${line} L${x(n - 1)} 100 L${x(0)} 100 Z`} className="fill-chart-1/10" />
                  <path
                    d={line}
                    className="fill-none stroke-chart-1"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
                <span
                  className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-chart-1 ring-2 ring-background"
                  style={{ left: `${x(active ?? n - 1)}%`, top: `${y(totals[active ?? n - 1]!)}%` }}
                  aria-hidden
                />
              </>
            ) : (
              <div className="absolute inset-0 flex" aria-hidden>
                {days.map((day, i) => (
                  <div key={day} className="flex h-full min-w-0 flex-1 flex-col-reverse items-center gap-[2px]">
                    {series.map((s, k) =>
                      s.values[i]! > 0 ? (
                        <span
                          key={s.name}
                          className={cn(
                            "min-h-[2px] w-[70%] max-w-6 transition-opacity",
                            FILL[k],
                            !series.slice(k + 1).some((above) => above.values[i]! > 0) && "rounded-t-[4px]",
                            active !== null && active !== i && "opacity-50",
                          )}
                          style={{ height: `${(s.values[i]! / top) * 100}%` }}
                        />
                      ) : null,
                    )}
                  </div>
                ))}
              </div>
            )}

            {empty && (
              <p className="absolute inset-0 grid place-items-center px-4 text-center text-sm text-muted">
                <span className="rounded-lg bg-background px-3 py-1">{emptyText}</span>
              </p>
            )}

            <div aria-live="polite">
              {active !== null && (
                <div
                  className="pointer-events-none absolute -top-2 z-10 rounded-lg border border-border bg-background px-3 py-2 text-sm whitespace-nowrap shadow-float"
                  style={x(active) > 50 ? { right: `calc(${100 - x(active)}% + 12px)` } : { left: `calc(${x(active)}% + 12px)` }}
                >
                  <p className="text-xs text-muted">{dayLabel(days[active]!, true)}</p>
                  {series.map((s, k) => (
                    <p key={s.name} className="flex items-center gap-1.5">
                      <span className={cn("h-0.5 w-3 rounded-full", FILL[k])} aria-hidden />
                      <span className="font-semibold">{show(s.values[active]!)}</span>
                      <span className="text-muted">{s.name}</span>
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="relative mt-2 h-4 text-xs text-muted" aria-hidden>
            {days.map((day, i) =>
              (n - 1 - i) % labelEvery === 0 ? (
                <span key={day} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${x(i)}%` }}>
                  {dayLabel(day)}
                </span>
              ) : null,
            )}
          </div>
        </div>
      </div>

      <details className="mt-3 text-sm">
        <summary className="w-fit cursor-pointer text-muted hover:text-foreground">View as table</summary>
        <div className="mt-2 max-h-56 overflow-auto rounded-lg border border-border">
          <table className="w-full text-left tabular-nums">
            <thead className="sticky top-0 bg-surface">
              <tr>
                <th scope="col" className="px-3 py-1.5 font-medium">Day</th>
                {series.map((s) => (
                  <th key={s.name} scope="col" className="px-3 py-1.5 text-right font-medium">{s.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days
                .map((day, i) => (
                  <tr key={day} className="border-t border-border">
                    <th scope="row" className="px-3 py-1.5 font-normal text-muted">{dayLabel(day, true)}</th>
                    {series.map((s) => (
                      <td key={s.name} className="px-3 py-1.5 text-right">{show(s.values[i]!)}</td>
                    ))}
                  </tr>
                ))
                .reverse()}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
