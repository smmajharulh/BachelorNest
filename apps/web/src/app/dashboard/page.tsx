import type { Metadata } from "next";
import Link from "next/link";
import { Heart, MessageSquare, Plus, Search } from "lucide-react";
import { canPostAds } from "@bachelornest/shared";
import type { ListingCardDTO, ListingStatus } from "@bachelornest/shared";
import { requireUser } from "@/lib/auth";
import { serverApi } from "@/lib/server-api";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser("/dashboard");
  const [mine, favIds] = await Promise.all([
    serverApi<ListingCardDTO[]>("/listings/mine").then((r) => r.data).catch(() => []),
    serverApi<string[]>("/favorites/ids").then((r) => r.data).catch(() => []),
  ]);

  const count = (s: ListingStatus) => mine.filter((l) => l.status === s).length;
  const views = mine.reduce((sum, l) => sum + l.viewCount, 0);

  const canPost = canPostAds(user.role);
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
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Hi, {user.name.split(" ")[0]} 👋</h1>
        <p className="text-muted">Here&apos;s what&apos;s happening with your account.</p>
      </div>

      {count("REJECTED") > 0 && (
        <Link href="/dashboard/listings" className="block rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {count("REJECTED")} ad{count("REJECTED") > 1 ? "s need" : " needs"} changes before it can go live → review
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
