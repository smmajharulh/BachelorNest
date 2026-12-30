import type { Metadata } from "next";
import Link from "next/link";
import { Heart, MessageSquare, Plus, Search } from "lucide-react";
import { canPostAds } from "@bachelornest/shared";
import type { ListingCardDTO, ListingStatus, OwnerViewsDTO } from "@bachelornest/shared";
import { requireUser } from "@/lib/auth";
import { serverApi } from "@/lib/server-api";
import { BarList } from "@/components/charts/BarList";
import { ChartsHeader } from "@/components/charts/ChartsHeader";
import { VerifiedTick } from "@/components/common/VerifiedTick";
import { DailyChart } from "@/components/charts/DailyChart";
import { countingNote, parseChartDays } from "@/components/charts/range";

export const metadata: Metadata = { title: "Dashboard" };

type Props = { searchParams: Promise<{ days?: string; ad?: string }> };

export default async function DashboardPage({ searchParams }: Props) {
  const sp = await searchParams;
  const days = parseChartDays(sp.days);
  const user = await requireUser("/dashboard");
  const [mine, favIds] = await Promise.all([
    serverApi<ListingCardDTO[]>("/listings/mine").then((r) => r.data).catch(() => []),
    serverApi<string[]>("/favorites/ids").then((r) => r.data).catch(() => []),
  ]);

  const count = (s: ListingStatus) => mine.filter((l) => l.status === s).length;
  const views = mine.reduce((sum, l) => sum + l.viewCount, 0);

  const canPost = canPostAds(user.role);
  // An ad picked from the list below the graph; ignored if it isn't one of theirs.
  const ad = mine.find((l) => l.id === sp.ad);
  const visits = canPost
    ? await serverApi<OwnerViewsDTO>(`/listings/mine/views?days=${days}${ad ? `&ad=${encodeURIComponent(ad.id)}` : ""}`)
        .then((r) => r.data)
        .catch(() => null)
    : null;
  const note = visits && countingNote(visits.countedSince, visits.days[0]!);
  const stats = canPost
    ? [
        { label: "Live ads", value: count("ACTIVE") },
        { label: "In review", value: count("PENDING") },
        { label: "Total views", value: views },
        { label: "Saved places", value: favIds.length },
      ]
    : [{ label: "Saved places", value: favIds.length }];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Hi, {user.name.split(" ")[0]}{user.isVerifiedOwner && <VerifiedTick />} 👋</h1>
        <p className="text-muted">Here&apos;s what&apos;s happening with your account.</p>
      </div>

      {count("REJECTED") > 0 && (
        <Link href="/dashboard/listings" className="block rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {count("REJECTED")} ad{count("REJECTED") > 1 ? "s need" : " needs"} changes before it can go live → review
        </Link>
      )}

      {count("ARCHIVED") > 0 && (
        <Link href="/dashboard/listings" className="block rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-medium text-violet-800 transition-colors hover:bg-violet-100 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-200">
          {count("ARCHIVED")} ad{count("ARCHIVED") > 1 ? "s were" : " was"} archived by our team → see why or ask to repost
        </Link>
      )}

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-background p-4 shadow-card">
            <dt className="text-sm text-muted">{s.label}</dt>
            <dd className="mt-1 text-3xl font-extrabold tracking-tight text-brand-700 dark:text-brand-300">{s.value}</dd>
          </div>
        ))}
      </dl>

      {visits && (
        <section className="space-y-3">
          <ChartsHeader title="Visits to your ads" days={days} basePath="/dashboard" params={{ ad: ad?.id }} />
          <div className="grid items-start gap-4 lg:grid-cols-3">
            <DailyChart
              className="lg:col-span-2"
              title={ad ? ad.title || "Untitled ad" : "All ads, visits per day"}
              subtitle={`Visits in the last ${days} days`}
              days={visits.days}
              kind="line"
              series={[{ name: "visits", values: visits.views }]}
              emptyText="No visits counted in this period"
            />
            <div className="space-y-2">
              <BarList
                title="Visits by ad"
                subtitle="Choose an ad to see its own graph"
                rows={visits.ads.slice(0, 8).map((a) => ({
                  label: a.title || "Untitled ad",
                  value: a.views,
                  selected: a.id === ad?.id,
                  href: `/dashboard?days=${days}&ad=${a.id}`,
                }))}
                emptyText="No visits counted in this period"
              />
              {ad && (
                <Link href={`/dashboard?days=${days}`} scroll={false} className="inline-block px-1 text-sm font-medium text-brand-700 hover:underline dark:text-brand-200">
                  Show all ads
                </Link>
              )}
            </div>
          </div>
          {note && <p className="text-sm text-muted">{note}</p>}
        </section>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {canPost ? (
          <QuickLink href="/dashboard/listings/new" icon={Plus} title="Post an ad" text="Let a seat, room or flat" />
        ) : (
          <QuickLink href="/dashboard/inquiries" icon={MessageSquare} title="Messages" text="Messages you sent to owners" />
        )}
        <QuickLink href="/listings" icon={Search} title="Find a place" text="Browse ads in Bashundhara" />
        <QuickLink href="/dashboard/favorites" icon={Heart} title="Saved places" text="Places you bookmarked" />
      </div>
    </div>
  );
}

function QuickLink({ href, icon: Icon, title, text }: { href: string; icon: typeof Plus; title: string; text: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-2xl border border-border bg-background p-4 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card-hover">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-brand">
        <Icon className="size-5" aria-hidden />
      </span>
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="text-sm text-muted">{text}</span>
      </span>
    </Link>
  );
}
