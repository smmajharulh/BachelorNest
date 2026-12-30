import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, GraduationCap, MapPin, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { LANDMARKS, canPostAds, type ListingCardDTO } from "@bachelornest/shared";
import { getCurrentUser } from "@/lib/auth";
import { viewerApi } from "@/lib/server-api";
import { formatNumber } from "@/lib/utils";
import { getI18n } from "@/i18n/server";
import { AreaGroups } from "@/components/home/AreaGroups";
import { HeroSearch } from "@/components/home/HeroSearch";
import { ListingCard } from "@/components/listings/ListingCard";
import heroImage from "@/assets/hero-skyline.webp";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const universities = LANDMARKS.filter((l) => l.type === "UNIVERSITY");

export default async function HomePage() {
  const [{ t, locale }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  const latest = await viewerApi<ListingCardDTO[]>("/listings?limit=6", { next: { revalidate: 60 } })
    .then((r) => r.data)
    .catch(() => []);

  const steps = [
    { icon: MapPin, title: t.home.how1t, text: t.home.how1 },
    { icon: MessageCircle, title: t.home.how2t, text: t.home.how2 },
    { icon: BadgeCheck, title: t.home.how3t, text: t.home.how3 },
  ];

  return (
    <>
      {/* Hero — the photo stops short of the section's end so the search card overlaps its edge. */}
      <section className="relative isolate">
        <div aria-hidden className="absolute inset-x-0 top-0 bottom-60 -z-10 overflow-hidden bg-brand-700 sm:bottom-12">
          <Image
            src={heroImage}
            alt=""
            fill
            preload
            sizes="(min-width: 768px) 100vw, 1200px"
            className="object-cover object-[86%_100%] sm:object-[70%_100%]"
          />
          {/* Keeps the white text readable where the sky is bright. */}
          <div className="absolute inset-0 bg-gradient-to-b from-brand-800/85 via-brand-700/65 via-55% to-transparent to-80% sm:bg-gradient-to-r sm:from-brand-700/85 sm:via-brand-700/60 sm:via-45% sm:to-transparent sm:to-75%" />
          <div className="absolute inset-0 hidden bg-brand-950/45 dark:block" />
        </div>
        <div className="mx-auto max-w-6xl px-4 pt-14 sm:pt-24">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-1 font-bangla text-xs font-semibold text-white backdrop-blur-sm">
            <Sparkles className="size-3.5" aria-hidden />
            {t.home.kicker}
          </p>
          <h1 className="mt-5 max-w-2xl text-4xl leading-[1.1] font-extrabold tracking-tight text-white sm:text-6xl">
            {t.home.titleA} <span className="text-brand-200">{t.home.titleB}</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">{t.home.subtitle}</p>
          <div className="mt-28 sm:mt-20">
            <HeroSearch />
          </div>
        </div>
      </section>

      {/* A few areas from each group; the rest are on /areas */}
      <div className="pt-14 sm:pt-16">
        <AreaGroups limit={4} />
      </div>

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
            <div aria-hidden className="absolute -bottom-28 left-10 -z-10 size-64 rounded-full bg-brand-300/10 blur-3xl" />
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
