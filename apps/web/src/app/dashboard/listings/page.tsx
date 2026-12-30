import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import type { ListingCardDTO, OwnerAdViewsDTO } from "@bachelornest/shared";
import { canPostAds } from "@bachelornest/shared";
import { requireUser } from "@/lib/auth";
import { serverApi } from "@/lib/server-api";
import { LandlordOnlyNotice } from "@/components/dashboard/LandlordOnlyNotice";
import { AdViewsChart } from "@/components/charts/AdViewsChart";
import { countingNote } from "@/components/charts/range";
import { ListingCard } from "@/components/listings/ListingCard";
import { ListingActions } from "@/components/dashboard/ListingActions";
import { Alert } from "@/components/ui/form";

export const metadata: Metadata = { title: "My ads" };

type Props = { searchParams: Promise<{ created?: string; updated?: string; draft?: string }> };

export default async function MyListingsPage({ searchParams }: Props) {
  const { created, updated, draft } = await searchParams;
  const [user, listings, visits] = await Promise.all([
    requireUser("/dashboard/listings"),
    serverApi<ListingCardDTO[]>("/listings/mine").then((r) => r.data),
    // The ads still show if the charts can't load.
    serverApi<OwnerAdViewsDTO>("/listings/mine/views/by-ad?days=30").then((r) => r.data).catch(() => null),
  ]);
  const canPost = canPostAds(user.role);
  // A tenant who switched from Landlord keeps managing old ads, but can't add new ones.
  if (!canPost && listings.length === 0) return <LandlordOnlyNotice />;
  const hasPosted = listings.some((l) => l.status !== "DRAFT");
  const note = visits && hasPosted && countingNote(visits.countedSince, visits.days[0]!);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">My ads</h1>
        {canPost && (
          <Link href="/dashboard/listings/new" className="inline-flex items-center gap-1 rounded-xl bg-brand shadow-brand transition-all hover:bg-brand-700 px-3 py-2 text-sm font-semibold text-white">
            <Plus className="size-4" aria-hidden /> Post an ad
          </Link>
        )}
      </div>

      {created && (
        <Alert kind="success">
          Your ad was submitted! Our team reviews new ads to keep BachelorNest scam-free — it usually goes live within a few hours.
        </Alert>
      )}
      {draft && <Alert kind="success">Draft saved. Only you can see it — tap Continue when you&apos;re ready to finish and submit it.</Alert>}
      {updated && <Alert kind="success">Your changes were saved.</Alert>}

      {listings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-4 py-16 text-center">
          <p className="font-semibold">You haven&apos;t posted any ads yet</p>
          <p className="mt-1 text-sm text-muted">Have a seat, room or flat to let? It takes about 3 minutes.</p>
          <Link href="/dashboard/listings/new" className="mt-4 inline-block rounded-xl bg-brand shadow-brand transition-all hover:bg-brand-700 px-4 py-2 text-sm font-semibold text-white">
            Post your first ad
          </Link>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {listings.map((l) => (
              <ListingCard
                key={l.id}
                listing={l}
                canSave={false}
                footer={
                  <div className="space-y-3">
                    {visits && l.status !== "DRAFT" && (
                      <AdViewsChart
                        days={visits.days}
                        views={visits.byAd[l.id]}
                        emptyText={l.publishedAt ? "No visits in this period" : "Starts when your ad goes live"}
                        // The dashboard has the full graph and table, for landlord accounts only.
                        href={canPost ? `/dashboard?days=30&ad=${l.id}` : undefined}
                      />
                    )}
                    <ListingActions listing={l} />
                  </div>
                }
              />
            ))}
          </div>
          {note && <p className="text-sm text-muted">{note}</p>}
        </>
      )}
    </div>
  );
}
