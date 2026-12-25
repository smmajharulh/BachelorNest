import { Search } from "lucide-react";
import { DHAKA_AREAS, LISTING_TYPES, LISTING_TYPE_LABELS } from "@bachelornest/shared";
import { fmt } from "@/i18n/dictionaries";
import { getI18n } from "@/i18n/server";
import { formatBdt } from "@/lib/utils";

/** The site covers Bashundhara R/A only, so search offers its blocks ("All blocks" = the whole area). */
const searchAreas = DHAKA_AREAS.filter((a) => a.parent);

const field =
  "h-12 w-full rounded-xl border border-border bg-surface/60 px-3.5 text-sm font-medium text-foreground transition-[border-color,box-shadow,background-color] hover:border-slate-300 focus:border-brand focus:bg-background focus:outline-none focus:ring-4 focus:ring-brand/15 dark:hover:border-slate-600";

/** Plain GET form → /listings?area=…&type=… (works without JavaScript). */
export async function HeroSearch() {
  const { t, locale } = await getI18n();

  return (
    <form
      action="/listings"
      method="get"
      className="grid gap-2.5 rounded-3xl border border-border/80 bg-background/95 p-3 shadow-float ring-1 ring-brand-600/5 backdrop-blur sm:grid-cols-2 sm:p-4 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]"
    >
      <label className="sr-only" htmlFor="area">{t.search.area}</label>
      <select id="area" name="area" className={field} defaultValue="">
        <option value="">{t.search.allAreas}</option>
        {searchAreas.map((a) => (
          <option key={a.slug} value={a.slug}>
            {locale === "bn" ? a.nameBn : a.name}
          </option>
        ))}
      </select>

      <label className="sr-only" htmlFor="type">{t.search.type}</label>
      <select id="type" name="type" className={field} defaultValue="">
        <option value="">{t.search.anyType}</option>
        {LISTING_TYPES.map((ty) => (
          <option key={ty} value={ty}>{LISTING_TYPE_LABELS[ty][locale]}</option>
        ))}
      </select>

      <label className="sr-only" htmlFor="gender">{t.search.for}</label>
      <select id="gender" name="gender" className={field} defaultValue="">
        <option value="">{t.search.maleFemale}</option>
        <option value="MALE">{t.search.male}</option>
        <option value="FEMALE">{t.search.female}</option>
      </select>

      <label className="sr-only" htmlFor="maxRent">{t.search.rent}</label>
      <select id="maxRent" name="maxRent" className={field} defaultValue="">
        <option value="">{t.search.anyBudget}</option>
        {[3000, 5000, 8000, 12000, 20000, 30000].map((v) => (
          <option key={v} value={v}>{fmt(t.search.upTo, { amount: formatBdt(v, locale) })}</option>
        ))}
      </select>

      <button
        type="submit"
        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-brand transition-all hover:-translate-y-px hover:bg-brand-700 active:translate-y-0 sm:col-span-2 lg:col-span-1"
      >
        <Search className="size-4" aria-hidden />
        {t.search.search}
      </button>
    </form>
  );
}
