"use client";

import Link from "next/link";
import { BedDouble, ImageOff, MapPin, Star, UtensilsCrossed } from "lucide-react";
import { GENDER_PREF_LABELS, LISTING_TYPE_LABELS, TENANT_PREF_LABELS, type ListingCardDTO } from "@bachelornest/shared";
import { fmt } from "@/i18n/dictionaries";
import { useI18n } from "@/i18n/client";
import { formatBdt, formatDayMonth, formatNumber, isAvailableNow } from "@/lib/utils";
import { imageUrl } from "@/lib/image-url";
import { FavoriteButton } from "./FavoriteButton";
import { useMismatchAlert } from "./MismatchAlertProvider";

/** `canSave={false}` hides the heart, e.g. on the owner's own ads. */
export function ListingCard({ listing, footer, canSave = true }: { listing: ListingCardDTO; footer?: React.ReactNode; canSave?: boolean }) {
  const { t, locale } = useI18n();
  const { isMismatch, show } = useMismatchAlert();
  const l = listing;
  const isDraft = l.status === "DRAFT";
  const href = isDraft ? `/dashboard/listings/${l.id}/edit` : `/listings/${l.slug}`;
  // Ads for the other gender stay in the list, but tapping one shows an alert instead of opening it.
  const onOpen = (e: React.MouseEvent) => {
    if (!l.genderPref || !isMismatch(l)) return;
    e.preventDefault();
    show(l.genderPref);
  };
  const chip = "rounded-full border border-border bg-surface px-2 py-0.5 font-medium text-foreground/80";

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-card-hover dark:hover:border-brand-800">
      <div className="relative">
        <Link href={href} onClick={onOpen} className="relative block aspect-[4/3] overflow-hidden bg-surface">
          {l.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- images come from our API/CDN, already resized
            <img src={imageUrl(l.coverUrl, 640)} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105" />
          ) : (
            <span className="grid size-full place-items-center bg-gradient-to-br from-surface to-brand-50/60 text-muted dark:to-brand-950/40">
              <ImageOff className="size-8 opacity-60" aria-hidden />
            </span>
          )}
          <span className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/25 to-transparent opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
          <span className="absolute top-3 right-14 left-3 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-background/95 px-2.5 py-1 text-xs font-semibold text-brand-800 shadow-sm backdrop-blur dark:text-brand-100">
              {LISTING_TYPE_LABELS[l.type][locale]}
            </span>
            {l.isFeatured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-1 text-xs font-semibold text-white shadow-md">
                <Star className="size-3 fill-current" aria-hidden /> {t.card.featured}
              </span>
            )}
          </span>
        </Link>
        {/* Outside the link: a button can't sit inside an <a>. */}
        {canSave && <FavoriteButton listingId={l.id} title={l.title} className="absolute top-3 right-3" />}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-xl font-extrabold tracking-tight text-brand-700 dark:text-brand-300">
          {isDraft && !l.rent ? "৳ —" : formatBdt(l.rent, locale)}
          <span className="text-sm font-medium tracking-normal text-muted"> {t.card.perMonth}</span>
        </p>
        <h3 className="line-clamp-2 font-semibold leading-snug">
          <Link href={href} onClick={onOpen} className="transition-colors hover:text-brand-700 dark:hover:text-brand-200">
            {l.title || (locale === "bn" ? "শিরোনাম ছাড়া খসড়া" : "Untitled draft")}
          </Link>
        </h3>
        <p className="flex items-center gap-1 text-sm text-muted">
          <MapPin className="size-3.5 shrink-0 text-brand-600 dark:text-brand-300" aria-hidden />
          {locale === "bn" ? l.area.nameBn : l.area.name}
        </p>
        <div className="mt-auto flex flex-wrap gap-1.5 border-t border-border/70 pt-3 text-xs">
          {l.genderPref && <span className={chip}>{GENDER_PREF_LABELS[l.genderPref][locale]}</span>}
          {l.tenantPref !== "ANY" && <span className={chip}>{TENANT_PREF_LABELS[l.tenantPref][locale]}</span>}
          {l.type === "SEAT" && l.availableSeats != null && (
            <span className={`inline-flex items-center gap-1 ${chip}`}>
              <BedDouble className="size-3" aria-hidden />
              {l.availableSeats === 1 ? t.card.seat : fmt(t.card.seats, { n: formatNumber(l.availableSeats, locale) })}
            </span>
          )}
          {l.mealSystem && (
            <span className={`inline-flex items-center gap-1 ${chip}`}>
              <UtensilsCrossed className="size-3" aria-hidden /> {t.card.meal}
            </span>
          )}
          <span className="rounded-full border border-brand-200 bg-brand-50 px-2 py-0.5 font-semibold text-brand-800 dark:border-brand-800 dark:bg-brand-900/40 dark:text-brand-100">
            {isAvailableNow(l.availableFrom)
              ? t.card.availableNow
              : fmt(t.card.from, { date: formatDayMonth(l.availableFrom, locale) })}
          </span>
        </div>
      </div>
      {footer && <div className="border-t border-border bg-surface/50 px-4 py-3">{footer}</div>}
    </article>
  );
}
