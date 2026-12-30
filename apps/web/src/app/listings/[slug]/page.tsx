import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  BadgeCheck,
  Bath,
  BedDouble,
  Building2,
  CalendarDays,
  Check,
  Eye,
  GraduationCap,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  ShieldAlert,
  UtensilsCrossed,
  Users,
  IdCard,
} from "lucide-react";
import {
  GENDER_PREF_LABELS,
  LISTING_TYPE_LABELS,
  TENANT_PREF_LABELS,
  type GenderPref,
  type ListingDetailDTO,
} from "@bachelornest/shared";
import { ApiClientError, api } from "@/lib/api";
import { serverApi } from "@/lib/server-api";
import { getSiteSettings } from "@/lib/settings";
import { formatBdt, formatDate, formatDayMonth, formatNumber, isAvailableNow, timeAgo, whatsappLink } from "@/lib/utils";
import { fmt } from "@/i18n/dictionaries";
import { getI18n } from "@/i18n/server";
import { ImageGallery } from "@/components/listings/ImageGallery";
import { FavoriteButton } from "@/components/listings/FavoriteButton";
import { InquiryForm } from "@/components/listings/InquiryForm";
import { GenderGateBox, GenderMismatchNotice } from "@/components/listings/GenderGateBox";
import { ReportButton } from "@/components/listings/ReportButton";
import { Alert } from "@/components/ui/form";
import { JsonLd } from "@/components/seo/JsonLd";
import { listingJsonLd } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

/** The ad, or `{ mismatch }` when it's only for the other gender and this visitor may not open it. */
async function load(slug: string): Promise<{ listing: ListingDetailDTO } | { mismatch: GenderPref }> {
  try {
    return { listing: (await serverApi<ListingDetailDTO>(`/listings/${encodeURIComponent(slug)}`)).data };
  } catch (e) {
    if (e instanceof ApiClientError && e.status === 404) notFound();
    if (e instanceof ApiClientError && e.status === 403) {
      const mismatch = (e.details as { genderMismatch?: GenderPref } | undefined)?.genderMismatch;
      if (mismatch) return { mismatch };
    }
    throw e;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    // Anonymous fetch: metadata must never include private contact details.
    const l = (await api<ListingDetailDTO>(`/listings/${encodeURIComponent(slug)}`, {
      cache: "no-store",
      headers: { "x-no-view": "1" }, // the page itself counts the visit
    })).data;
    const summary = `${LISTING_TYPE_LABELS[l.type].en} in ${l.area.name} · ${formatBdt(l.rent)}/month`;
    return {
      title: `${l.title} — ${l.area.name}`,
      description: `${summary}. ${l.description.slice(0, 140)}`,
      alternates: { canonical: `/listings/${l.slug}` },
      openGraph: {
        type: "website",
        siteName: "BachelorNest",
        locale: "en_BD",
        url: `/listings/${l.slug}`,
        title: l.title,
        description: summary,
        // Without a photo the site-wide share image (app/opengraph-image.tsx) is used.
        ...(l.images[0] ? { images: [{ url: l.images[0].url, alt: l.title }] } : {}),
      },
      robots: l.status === "ACTIVE" ? undefined : { index: false },
    };
  } catch {
    return { title: "Listing" };
  }
}

export default async function ListingDetailPage({ params }: Props) {
  const { slug } = await params;
  const [result, { t, locale }, settings] = await Promise.all([load(slug), getI18n(), getSiteSettings()]);
  if ("mismatch" in result) return <GenderMismatchNotice adPref={result.mismatch} />;
  const l = result.listing;
  if (l.status === "DRAFT" && l.isOwner) redirect(`/dashboard/listings/${l.id}/edit`);
  const d = t.detail;
  const loggedIn = l.owner.phone !== null || l.contactLocked || l.genderGate !== null || l.idCardRequired;
  const passHref = `/premium?next=${encodeURIComponent(`/listings/${slug}`)}`;
  const unlock =
    locale === "bn"
      ? { title: "ফোন নম্বর ও ঠিকানা লক করা", text: `${formatNumber(settings.passDays, locale)} দিনের কন্টাক্ট পাস নিন — সব বাড়িওয়ালার নম্বর ও ঠিকানা দেখুন।`, cta: `${formatBdt(settings.passFeeBdt, locale)} দিয়ে আনলক করুন` }
      : { title: "Phone & address are locked", text: `Get a ${settings.passDays}-day contact pass to see every landlord's number and address.`, cta: `Unlock for ${formatBdt(settings.passFeeBdt, locale)}` };
  const loginHref = `/login?next=${encodeURIComponent(`/listings/${slug}`)}`;
  const n = (x: number) => formatNumber(x, locale);
  const areaName = locale === "bn" ? l.area.nameBn : l.area.name;

  const facts = [
    { icon: Building2, label: d.type, value: LISTING_TYPE_LABELS[l.type][locale] },
    // Signed-out visitors don't see which gender the ad is for.
    l.genderPref ? { icon: Users, label: d.for, value: GENDER_PREF_LABELS[l.genderPref][locale] } : null,
    { icon: GraduationCap, label: d.preferred, value: TENANT_PREF_LABELS[l.tenantPref][locale] },
    {
      icon: CalendarDays,
      label: d.moveIn,
      value: isAvailableNow(l.availableFrom) ? t.card.availableNow : formatDayMonth(l.availableFrom, locale),
    },
    l.type === "SEAT" && l.availableSeats != null
      ? {
          icon: BedDouble,
          label: d.seats,
          value: l.totalSeats
            ? fmt(d.seatsFree, { free: n(l.availableSeats), total: n(l.totalSeats) })
            : fmt(d.seatsFreeOnly, { free: n(l.availableSeats) }),
        }
      : l.bedrooms != null
        ? { icon: BedDouble, label: d.bedrooms, value: n(l.bedrooms) }
        : null,
    l.bathrooms != null ? { icon: Bath, label: d.bathrooms, value: n(l.bathrooms) } : null,
    l.floor != null ? { icon: Building2, label: d.floor, value: l.floor === 0 ? d.ground : n(l.floor) } : null,
    { icon: UtensilsCrossed, label: d.mealSystem, value: l.mealSystem ? d.yes : d.no },
  ].filter((f): f is NonNullable<typeof f> => f !== null);

  const statusNote =
    l.status === "RENTED"
      ? d.statusRented
      : l.status === "PENDING"
        ? d.statusPending
        : l.status === "REJECTED"
          ? fmt(d.statusRejected, { reason: l.rejectionReason ?? "—" })
          : l.status === "ARCHIVED"
            ? d.statusArchived
          : l.status !== "ACTIVE"
            ? fmt(d.statusOther, { status: l.status.toLowerCase() })
            : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
      {(l.status === "ACTIVE" || l.status === "RENTED") && <JsonLd data={listingJsonLd(l)} />}
      {statusNote && (
        <div className="mb-4">
          <Alert kind="info">{statusNote}</Alert>
        </div>
      )}

      <nav className="mb-5 text-sm text-muted">
        <Link href="/listings" className="font-medium transition-colors hover:text-brand-700 dark:hover:text-brand-200">{d.listings}</Link> /{" "}
        <Link href={`/rent/${l.area.slug}`} className="font-medium transition-colors hover:text-brand-700 dark:hover:text-brand-200">{areaName}</Link>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px] lg:gap-10">
        <div className="min-w-0 space-y-8">
          <div className="relative">
            <ImageGallery images={l.images} title={l.title} />
            <FavoriteButton listingId={l.id} title={l.title} className="absolute top-3 right-3" />
          </div>

          <div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">{l.title}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-muted">
              <MapPin className="size-4 text-brand-600 dark:text-brand-300" aria-hidden /> {l.area.name} · <span className="font-bangla">{l.area.nameBn}</span>
            </p>
            <p className="mt-2 flex items-center gap-3 text-xs text-muted">
              {l.publishedAt && <span>{fmt(d.posted, { ago: timeAgo(l.publishedAt, locale) })}</span>}
              <span className="inline-flex items-center gap-1"><Eye className="size-3" aria-hidden /> {fmt(d.views, { n: n(l.viewCount) })}</span>
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-2xl border border-border bg-surface/60 p-4 transition-colors hover:border-brand-200 dark:hover:border-brand-800">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-muted"><Icon className="size-3.5 text-brand-600 dark:text-brand-300" aria-hidden /> {label}</dt>
                <dd className="mt-1.5 text-sm font-bold">{value}</dd>
              </div>
            ))}
          </dl>

          <section>
            <h2 className="text-xl font-bold">{d.about}</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-foreground/90">{l.description}</p>
          </section>

          {l.amenities.length > 0 && (
            <section>
              <h2 className="text-xl font-bold">{d.amenities}</h2>
              <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {l.amenities.map((a) => (
                  <li key={a.id} className="flex items-center gap-2.5 rounded-xl border border-border px-3 py-2.5 text-sm font-medium">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300"><Check className="size-3.5" aria-hidden /></span> {locale === "bn" ? a.nameBn : a.name}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {l.landmarks.length > 0 && (
            <section>
              <h2 className="text-xl font-bold">{d.nearby}</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {l.landmarks.map((lm) => (
                  <Link key={lm.id} href={`/near/${lm.slug}`} title={lm.name} className="rounded-full border border-border bg-background px-3.5 py-1.5 font-sans text-sm font-medium shadow-card transition-colors hover:border-brand hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-brand-900/40 dark:hover:text-brand-100">
                    {lm.shortName}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {!l.isOwner && l.status === "ACTIVE" && (
            <ReportButton listingId={l.id} loggedIn={loggedIn} loginHref={loginHref} />
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="card relative overflow-hidden p-6">
            <div aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-400 via-brand-600 to-brand-300" />
            <p className="text-3xl font-extrabold tracking-tight text-brand-700 sm:text-4xl dark:text-brand-300">
              {formatBdt(l.rent, locale)}<span className="text-base font-medium tracking-normal text-muted"> {t.card.perMonth}</span>
            </p>
            <dl className="mt-3 space-y-1.5 text-sm">
              {l.deposit != null && <Row label={d.deposit} value={formatBdt(l.deposit, locale)} />}
              {l.serviceCharge != null && <Row label={d.serviceCharge} value={formatBdt(l.serviceCharge, locale)} />}
              <Row label={d.utilities} value={l.utilitiesIncluded ? d.included : d.separate} />
              <Row label={d.availableFrom} value={formatDate(l.availableFrom, locale)} />
            </dl>

            <hr className="my-4 border-border" />

            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-full bg-gradient-to-br from-brand-100 to-brand-200 font-bold text-brand-800">
                {l.owner.name.charAt(0).toUpperCase()}
              </span>
              <div>
                <p className="flex items-center gap-1 font-semibold">
                  {l.owner.name}
                  {l.owner.isVerifiedOwner && <BadgeCheck className="size-4 text-brand-600" aria-label={d.verifiedOwner} />}
                </p>
                <p className="text-xs text-muted">{fmt(d.memberSince, { date: formatDate(l.owner.memberSince, locale) })}</p>
              </div>
            </div>

            {l.isOwner ? (
              <Link href={`/dashboard/listings/${l.id}/edit`} className="mt-4 block rounded-xl border border-border py-3 text-center text-sm font-semibold shadow-card transition-colors hover:bg-surface">
                {d.editAd}
              </Link>
            ) : l.genderGate && l.genderPref ? (
              <GenderGateBox adPref={l.genderPref} />
            ) : l.idCardRequired ? (
              <div className="mt-4 space-y-3 rounded-xl border border-dashed border-brand/50 bg-brand-50 p-4 text-sm dark:bg-brand-900/30">
                <p className="flex items-center gap-1.5 font-semibold">
                  <IdCard className="size-4" aria-hidden />
                  {locale === "bn" ? "যোগাযোগের আগে আপনার আইডি কার্ড যোগ করুন" : "Add your ID card to contact owners"}
                </p>
                <p className="text-muted">
                  {locale === "bn"
                    ? "ছাত্র/ছাত্রীরা বিশ্ববিদ্যালয়ের আইডি কার্ড আর চাকরিজীবীরা অফিসের আইডি কার্ডের ছবি দিন। এটি গোপন থাকে — শুধু আপনি ও আমাদের টিম দেখতে পারে।"
                    : "Students add their university ID card, job holders their job ID card. It stays private — only you and our team can see it."}
                </p>
                <Link href="/dashboard/profile" className="flex items-center justify-center rounded-xl bg-brand py-3 font-semibold text-white shadow-brand transition-all hover:-translate-y-px hover:bg-brand-700">
                  {locale === "bn" ? "প্রোফাইলে যোগ করুন" : "Add it in your profile"}
                </Link>
              </div>
            ) : loggedIn && l.owner.phone ? (
              <div className="mt-4 space-y-2">
                {l.addressLine && (
                  <p className="flex items-start gap-1.5 text-sm"><MapPin className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden /> {l.addressLine}</p>
                )}
                <a href={`tel:${l.owner.phone}`} data-track="contact_call" data-track-id={l.id} className="flex items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-semibold text-white shadow-brand transition-all hover:-translate-y-px hover:bg-brand-700">
                  <Phone className="size-4" aria-hidden /> {fmt(d.call, { phone: l.owner.phone })}
                </a>
                <a
                  href={whatsappLink(l.owner.phone, fmt(d.whatsappText, { title: l.title }))}
                  data-track="contact_whatsapp"
                  data-track-id={l.id}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl border border-border py-3 text-sm font-semibold shadow-card transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-200"
                >
                  <MessageCircle className="size-4" aria-hidden /> {d.whatsapp}
                </a>
                {l.status === "ACTIVE" && <InquiryForm listingId={l.id} />}
              </div>
            ) : l.contactLocked ? (
              <div className="mt-4 space-y-2">
                <div className="rounded-xl border border-dashed border-brand/50 bg-brand-50 p-4 text-sm dark:bg-brand-900/30">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <Lock className="size-4" aria-hidden /> {unlock.title}
                  </p>
                  <p className="mt-1 text-muted">{unlock.text}</p>
                </div>
                <Link href={passHref} data-track="contact_pass_cta" data-track-id={l.id} className="flex items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-semibold text-white shadow-brand transition-all hover:-translate-y-px hover:bg-brand-700">
                  {unlock.cta}
                </Link>
                {l.status === "ACTIVE" && <InquiryForm listingId={l.id} />}
              </div>
            ) : (
              <Link href={loginHref} className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-semibold text-white shadow-brand transition-all hover:-translate-y-px hover:bg-brand-700">
                <Lock className="size-4" aria-hidden /> {d.loginToContact}
              </Link>
            )}
          </div>

          <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
            <ShieldAlert className="size-5 shrink-0" aria-hidden />
            <p>
              <strong>{d.safetyTitle}</strong> {d.safetyText}{" "}
              <Link href="/safety-tips" className="font-semibold underline underline-offset-2">{t.footer.safetyTips}</Link>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
