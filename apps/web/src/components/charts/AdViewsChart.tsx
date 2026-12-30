"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import Link from "next/link";
import { cn, formatNumber } from "@/lib/utils";
import { dayLabel } from "./range";

const visits = (n: number) => `${formatNumber(n)} ${n === 1 ? "visit" : "visits"}`;

/**
 * Small visits-per-day chart for an ad card. The line above the columns shows the total, or the day being
 * pointed at (mouse, touch, arrow keys): the card clips its content, so a floating tooltip would be cut off.
 */
export function AdViewsChart({
  days,
  views,
  emptyText,
  href,
}: {
  /** "2026-12-28", oldest first. */
  days: string[];
  /** One number per day; missing when the ad had no visits. */
  views?: number[];
  emptyText: string;
  /** Where the full graph is. */
  href?: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const n = days.length;
  const values = views ?? days.map(() => 0);
  const total = values.reduce((a, b) => a + b, 0);
  // At least 4, so one or two visits don't fill the chart.
  const top = Math.max(4, ...values);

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

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <p aria-live="polite" className="text-muted">
          <span className="text-sm font-semibold text-foreground">{visits(active === null ? total : values[active]!)}</span>{" "}
          {active === null ? `in the last ${n} days` : `on ${dayLabel(days[active]!, true)}`}
        </p>
        {href && total > 0 && (
          <Link href={href} className="shrink-0 font-medium text-brand-700 hover:underline dark:text-brand-200">
            Details
          </Link>
        )}
      </div>

      {total === 0 ? (
        <p className="mt-2 grid h-14 place-items-center border-b border-muted/50 text-xs text-muted">{emptyText}</p>
      ) : (
        <div
          className="mt-2 flex h-14 touch-pan-y border-b border-muted/50 outline-offset-4"
          role="group"
          tabIndex={0}
          aria-label="Visits per day. Use the left and right arrow keys to read each day."
          onPointerMove={onPointer}
          onPointerDown={onPointer}
          onPointerLeave={() => setActive(null)}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && setActive(n - 1)}
          onBlur={() => setActive(null)}
          onKeyDown={onKey}
        >
          {values.map((v, i) => (
            <span key={days[i]} className={cn("flex h-full min-w-0 flex-1 items-end justify-center", active === i && "bg-muted/15")} aria-hidden>
              {v > 0 && (
                <span
                  className={cn("min-h-[2px] w-[70%] rounded-t-[2px] bg-chart-1 transition-opacity", active !== null && active !== i && "opacity-50")}
                  style={{ height: `${(v / top) * 100}%` }}
                />
              )}
            </span>
          ))}
        </div>
      )}

      <div className="mt-1 flex justify-between text-xs text-muted" aria-hidden>
        <span>{dayLabel(days[0]!)}</span>
        <span>{dayLabel(days[n - 1]!)}</span>
      </div>
    </div>
  );
}
