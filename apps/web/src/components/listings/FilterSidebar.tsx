import Link from "next/link";
import {
  LISTING_TYPES,
  LISTING_TYPE_LABELS,
  type AmenityDTO,
  type AreaDTO,
  type LandmarkDTO,
  type ListingSearchQuery,
} from "@bachelornest/shared";
import { fmt, type Dictionary, type Locale } from "@/i18n/dictionaries";
import { inputClass } from "@/components/ui/form";
import { cn } from "@/lib/utils";

type Props = {
  areas: AreaDTO[];
  amenities: AmenityDTO[];
  landmarks: LandmarkDTO[];
  current: Partial<ListingSearchQuery>;
  /** Only signed-in visitors can filter by gender. */
  showGender: boolean;
  t: Dictionary;
  locale: Locale;
};

/** Plain GET form so filters work without JavaScript and URLs are shareable. */
export function FilterSidebar({ areas, amenities, landmarks, current, showGender, t, locale }: Props) {
  const selectedAmenities = new Set(current.amenities ?? []);
  const s = t.search;
  const name = (x: { name: string; nameBn: string }) => (locale === "bn" ? x.nameBn : x.name);

  return (
    <form action="/listings" method="get" className="card space-y-5 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold">{s.filters}</h2>
        <Link href="/listings" className="rounded-lg px-2 py-1 text-sm font-medium text-brand-700 transition-colors hover:bg-brand-50 dark:text-brand-200 dark:hover:bg-brand-900/40">
          {s.reset}
        </Link>
      </div>

      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">{s.keyword}</span>
        <input name="q" defaultValue={current.q} placeholder={s.keywordPh} className={inputClass} />
      </label>

      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">{s.area}</span>
        <select name="area" defaultValue={current.area ?? ""} className={inputClass}>
          <option value="">{s.allDhaka}</option>
          {areas.map((a) => (
            <optgroup key={a.slug} label={name(a)}>
              {/* With a single top-level area, "All of X" would repeat the first option. */}
              {areas.length > 1 && <option value={a.slug}>{fmt(s.allOf, { name: name(a) })}</option>}
              {a.children?.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {name(c)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">{s.near}</span>
        <select name="near" defaultValue={current.near ?? ""} className={inputClass}>
          <option value="">{s.anywhere}</option>
          {landmarks.map((l) => (
            <option key={l.slug} value={l.slug}>
              {l.shortName}
            </option>
          ))}
        </select>
      </label>

      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">{s.type}</span>
        <select name="type" defaultValue={current.type ?? ""} className={inputClass}>
          <option value="">{s.any}</option>
          {LISTING_TYPES.map((ty) => (
            <option key={ty} value={ty}>
              {LISTING_TYPE_LABELS[ty][locale]}
            </option>
          ))}
        </select>
      </label>

      <div className={cn("grid gap-2", showGender && "grid-cols-2")}>
        {showGender && (
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">{s.for}</span>
            <select name="gender" defaultValue={current.gender ?? ""} className={inputClass}>
              <option value="">{s.anyone}</option>
              <option value="MALE">{s.male}</option>
              <option value="FEMALE">{s.female}</option>
            </select>
          </label>
        )}
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">{s.iAm}</span>
          <select name="tenant" defaultValue={current.tenant ?? ""} className={inputClass}>
            <option value="">{s.any}</option>
            <option value="STUDENT">{s.student}</option>
            <option value="JOB_HOLDER">{s.jobHolder}</option>
          </select>
        </label>
      </div>

      <fieldset className="space-y-1.5 text-sm">
        <legend className="font-medium">{s.rent}</legend>
        <div className="grid grid-cols-2 gap-2 pt-1.5">
          <input name="minRent" type="number" min={0} step={500} placeholder={s.min} defaultValue={current.minRent} className={inputClass} aria-label={s.min} />
          <input name="maxRent" type="number" min={0} step={500} placeholder={s.max} defaultValue={current.maxRent} className={inputClass} aria-label={s.max} />
        </div>
      </fieldset>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="meal" value="true" defaultChecked={current.meal === true} className="size-4 accent-brand-600" />
        {s.meal}
      </label>

      <details open={selectedAmenities.size > 0} className="text-sm">
        <summary className="cursor-pointer font-medium transition-colors hover:text-brand-700 dark:hover:text-brand-200">{s.amenities}</summary>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {amenities.map((a) => (
            <label key={a.slug} className="flex items-center gap-2">
              <input
                type="checkbox"
                name="amenities"
                value={a.slug}
                defaultChecked={selectedAmenities.has(a.slug)}
                className="size-4 accent-brand-600"
              />
              <span className="truncate">{name(a)}</span>
            </label>
          ))}
        </div>
      </details>

      <input type="hidden" name="sort" value={current.sort ?? "newest"} />
      <button type="submit" className="w-full rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-brand transition-all hover:bg-brand-700 active:translate-y-px">
        {s.apply}
      </button>
    </form>
  );
}
