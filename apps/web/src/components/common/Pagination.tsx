"use client";

import Link from "next/link";
import type { PaginationMeta } from "@bachelornest/shared";
import { useI18n } from "@/i18n/client";
import { cn, formatNumber } from "@/lib/utils";

/** Keeps all current query params and only changes ?page= */
export function Pagination({
  meta,
  basePath,
  params,
  hash = "",
}: {
  meta: PaginationMeta;
  basePath: string;
  params: Record<string, string | string[] | undefined>;
  /** e.g. "#ads", for a list that isn't at the top of its page. */
  hash?: string;
}) {
  const { t, locale } = useI18n();
  if (meta.totalPages <= 1) return null;

  const href = (page: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (k === "page" || v === undefined || v === "") continue;
      for (const item of Array.isArray(v) ? v : [v]) sp.append(k, item);
    }
    sp.set("page", String(page));
    return `${basePath}?${sp}${hash}`;
  };

  const pages = Array.from({ length: meta.totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === meta.totalPages || Math.abs(p - meta.page) <= 1,
  );

  const item = "grid min-w-10 place-items-center rounded-xl border border-border bg-background px-3 py-2 text-sm font-medium shadow-card transition-colors";

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-1.5">
      {meta.page > 1 && (
        <Link href={href(meta.page - 1)} className={cn(item, "hover:bg-surface")}>
          {t.search.prev}
        </Link>
      )}
      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-1.5">
          {i > 0 && p - pages[i - 1]! > 1 && <span className="text-muted">…</span>}
          <Link
            href={href(p)}
            aria-current={p === meta.page ? "page" : undefined}
            className={cn(item, p === meta.page ? "border-brand bg-brand text-white shadow-brand" : "hover:bg-surface")}
          >
            {formatNumber(p, locale)}
          </Link>
        </span>
      ))}
      {meta.page < meta.totalPages && (
        <Link href={href(meta.page + 1)} className={cn(item, "hover:bg-surface")}>
          {t.search.next}
        </Link>
      )}
    </nav>
  );
}
