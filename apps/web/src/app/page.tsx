import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BadgeCheck, GraduationCap, MapPin, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { LANDMARKS, POPULAR_AREAS, canPostAds, type ListingCardDTO } from "@bachelornest/shared";
import { getCurrentUser } from "@/lib/auth";
import { api } from "@/lib/api";
import { formatNumber } from "@/lib/utils";
import { fmt } from "@/i18n/dictionaries";
import { getI18n } from "@/i18n/server";
import { HeroSearch } from "@/components/home/HeroSearch";
import { ListingCard } from "@/components/listings/ListingCard";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const universities = LANDMARKS.filter((l) => l.type === "UNIVERSITY");

export default async function HomePage() {
  const [{ t, locale }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  const [latest, counts] = await Promise.all([
    api<ListingCardDTO[]>("/listings?limit=6", { next: { revalidate: 60 } })
      .then((r) => r.data)
      .catch(() => []),
    api<Record<string, number>>("/seo/area-counts", { next: { revalidate: 300 } })
      .then((r) => r.data)
      .catch(() => ({}) as Record<string, number>),
  ]);

  const steps = [
    { icon: MapPin, title: t.home.how1t, text: t.home.how1 },
    { icon: MessageCircle, title: t.home.how2t, text: t.home.how2 },
    { icon: BadgeCheck, title: t.home.how3t, text: t.home.how3 },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-gradient-to-b from-brand-50 via-brand-50/40 to-background dark:from-brand-950/60 dark:via-brand-950/20">
        <div aria-hidden className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]" />
        <div aria-hidden className="absolute -top-32 -right-24 -z-10 size-[28rem] rounded-full bg-brand-300/30 blur-3xl dark:bg-brand-600/20" />
        <div aria-hidden className="absolute top-40 -left-32 -z-10 size-80 rounded-full bg-amber-200/30 blur-3xl dark:bg-amber-500/10" />
        <div className="mx-auto max-w-6xl px-4 pt-14 pb-14 sm:pt-24 sm:pb-20">
          <p className="eyebrow font-bangla">
            <Sparkles className="size-3.5" aria-hidden />
            {t.home.kicker}
          </p>
          <h1 className="mt-5 max-w-3xl text-4xl leading-[1.1] font-extrabold tracking-tight sm:text-6xl">
            {t.home.titleA}{" "}
            <span className="bg-gradient-to-r from-brand-600 via-brand-500 to-emerald-400 bg-clip-text text-transparent">
              {t.home.titleB}
            </span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">{t.home.subtitle}</p>
          <div className="mt-10">
            <HeroSearch />
          </div>
        </div>
      </section>

      {/* Popular areas */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:py-16">
        <h2 className="section-title">{t.home.popularAreas}</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {POPULAR_AREAS.map((a) => (
            <Link
              key={a.slug}
              href={`/rent/${a.slug}`}
              className="group relative flex items-start gap-3 rounded-2xl border border-border bg-background p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card-hover dark:hover:border-brand-700"
            >
              <span className="hidden size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand group-hover:text-white sm:grid dark:bg-brand-900/40 dark:text-brand-200">
                <MapPin className="size-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
              <p className="font-semibold leading-snug group-hover:text-brand-700 dark:group-hover:text-brand-200">
                {locale === "bn" ? a.nameBn : a.name}
              </p>
              <p className="mt-0.5 text-sm text-muted">
                {counts[a.slug]
                  ? fmt(t.home.listingsCount, { n: formatNumber(counts[a.slug]!, locale) })
                  : locale === "bn"
                    ? a.name
                    : a.nameBn}
              </p>
              </div>
              <ArrowUpRight
                className="absolute top-3 right-3 size-4 text-muted opacity-0 transition-opacity group-hover:opacity-100"
                aria-hidden
              />
            </Link>
          ))}
        </div>
      </section>

      {/* Latest listings */}
      {latest.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-14 sm:pb-16">
          <div className="flex items-end justify-between gap-4">
            <h2 className="section-title">{t.home.latest}</h2>
            <Link
              href="/listings"
              className="group inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-background px-3.5 py-1.5 text-sm font-semibold text-brand-700 shadow-card transition-colors hover:border-brand-300 hover:bg-brand-50 dark:text-brand-200 dark:hover:bg-brand-900/40"
            >
              {t.home.seeAll} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        </section>
      )}

      {/* Near universities */}
      <section className="mx-auto max-w-6xl px-4 pb-14 sm:pb-16">
        <h2 className="section-title">{t.home.nearUni}</h2>
        <div className="mt-6 flex flex-wrap gap-2.5">
          {universities.map((u) => (
            <Link
              key={u.slug}
              href={`/near/${u.slug}`}
              title={u.name}
              className="group inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 font-sans text-sm font-semibold shadow-card transition-all hover:-translate-y-px hover:border-brand hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-brand-900/40 dark:hover:text-brand-100"
            >
              <GraduationCap className="size-4 text-brand-600 dark:text-brand-300" aria-hidden />
              {u.shortName}
            </Link>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-border bg-surface">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-14 sm:grid-cols-3 sm:gap-6 sm:py-16">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="card relative overflow-hidden p-6">
              <span aria-hidden className="absolute -top-4 -right-1 font-sans text-8xl font-black text-brand-600/[0.06] select-none dark:text-brand-300/[0.08]">
                {i + 1}
              </span>
              <span className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-brand">
                <Icon className="size-5" aria-hidden />
              </span>
              <p className="mt-4 text-lg font-bold">
                {formatNumber(i + 1, locale)}. {title}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Landlord CTA — hidden for logged-in tenants */}
      {(!user || canPostAds(user.role)) && (
        <section className="mx-auto max-w-6xl px-4 py-14 sm:py-16">
          <div className="relative isolate flex flex-col items-start justify-between gap-6 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 p-8 text-white shadow-float sm:flex-row sm:items-center sm:p-10">
            <div aria-hidden className="absolute -top-24 -right-16 -z-10 size-72 rounded-full bg-brand-400/30 blur-3xl" />
            <div aria-hidden className="absolute -bottom-28 left-10 -z-10 size-64 rounded-full bg-emerald-300/10 blur-3xl" />
            <div>
              <h2 className="text-2xl font-extrabold sm:text-3xl">{t.home.ctaTitle}</h2>
              <p className="mt-2 max-w-xl text-brand-100">{t.home.ctaText}</p>
            </div>
            <Link
              href="/dashboard/listings/new"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-6 py-3.5 font-semibold text-brand-800 shadow-lg transition-all hover:-translate-y-0.5 hover:bg-brand-50 focus-visible:outline-white"
            >
              <ShieldCheck className="size-5" aria-hidden />
              {t.home.ctaButton}
            </Link>
          </div>
        </section>
      )}
    </>
  );
}
