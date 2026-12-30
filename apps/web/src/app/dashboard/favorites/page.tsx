import type { Metadata } from "next";
import Link from "next/link";
import type { ListingCardDTO } from "@bachelornest/shared";
import { serverApi } from "@/lib/server-api";
import { ListingCard } from "@/components/listings/ListingCard";
import { StatusBadge } from "@/components/dashboard/StatusBadge";

export const metadata: Metadata = { title: "Saved places" };

export default async function FavoritesPage() {
  const favorites = (await serverApi<ListingCardDTO[]>("/favorites")).data;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Saved places</h1>
      {favorites.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-4 py-16 text-center">
          <p className="font-semibold">Nothing saved yet</p>
          <p className="mt-1 text-sm text-muted">Tap the heart on any listing to keep it here.</p>
          <Link href="/listings" className="mt-4 inline-block rounded-xl bg-brand shadow-brand transition-all hover:bg-brand-700 px-4 py-2 text-sm font-semibold text-white">
            Browse listings
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {favorites.map((l) => (
            <ListingCard key={l.id} listing={l} footer={l.status !== "ACTIVE" ? <StatusBadge status={l.status} /> : undefined} />
          ))}
        </div>
      )}
    </div>
  );
}
