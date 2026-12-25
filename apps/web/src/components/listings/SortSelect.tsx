"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useI18n } from "@/i18n/client";

export function SortSelect({ value }: { value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { t } = useI18n();

  return (
    <select
      aria-label="Sort"
      value={value}
      onChange={(e) => {
        const sp = new URLSearchParams(params);
        sp.set("sort", e.target.value);
        sp.delete("page");
        router.push(`${pathname}?${sp}`);
      }}
      className="rounded-xl border border-border bg-background px-3.5 py-2 text-sm font-medium shadow-card transition-colors hover:border-slate-300 focus:border-brand focus:ring-4 focus:ring-brand/15 focus:outline-none dark:hover:border-slate-600"
    >
      <option value="newest">{t.search.sortNewest}</option>
      <option value="price_asc">{t.search.sortLow}</option>
      <option value="price_desc">{t.search.sortHigh}</option>
    </select>
  );
}
