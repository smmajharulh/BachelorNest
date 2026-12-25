"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ListingCardDTO } from "@bachelornest/shared";
import { api, ApiClientError } from "@/lib/api";
import { StatusBadge } from "./StatusBadge";

export function ListingActions({ listing }: { listing: ListingCardDTO }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function act(fn: () => Promise<unknown>, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setError(undefined);
    try {
      await fn();
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const btn = "rounded-md px-2 py-1 text-xs font-semibold hover:bg-surface disabled:opacity-50";
  const canRenew = ["EXPIRED", "RENTED"].includes(listing.status) && listing.publishedAt;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusBadge status={listing.status} />
        <div className="flex flex-wrap gap-1">
          {listing.status === "AWAITING_PAYMENT" && (
            <Link href={`/dashboard/listings/${listing.id}/pay`} className={`${btn} bg-brand text-white hover:bg-brand-700`}>
              Pay now
            </Link>
          )}
          <Link href={`/dashboard/listings/${listing.id}/edit`} className={btn}>
            Edit
          </Link>
          {listing.status === "ACTIVE" && (
            <button
              className={btn}
              disabled={busy}
              onClick={() => act(() => api(`/listings/${listing.id}/status`, { method: "POST", json: { action: "MARK_RENTED" } }))}
            >
              Mark rented
            </button>
          )}
          {canRenew && (
            <button
              className={btn}
              disabled={busy}
              onClick={() =>
                act(async () => {
                  const r = await api<{ status: string }>(`/listings/${listing.id}/status`, { method: "POST", json: { action: "RENEW" } });
                  // With fees on, a repost waits for its payment.
                  if (r.data.status === "AWAITING_PAYMENT") router.push(`/dashboard/listings/${listing.id}/pay`);
                })
              }
            >
              Repost
            </button>
          )}
          <button
            className={`${btn} text-red-600`}
            disabled={busy}
            onClick={() => act(() => api(`/listings/${listing.id}`, { method: "DELETE" }), "Delete this ad permanently? This can't be undone.")}
          >
            Delete
          </button>
        </div>
      </div>
      {listing.status === "REJECTED" && listing.rejectionReason && (
        <p className="text-xs text-red-600">Reason: {listing.rejectionReason}</p>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
