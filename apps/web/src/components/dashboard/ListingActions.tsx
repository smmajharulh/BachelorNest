"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ListingCardDTO } from "@bachelornest/shared";
import { api, ApiClientError } from "@/lib/api";
import { AlertPopup } from "@/components/common/AlertPopup";
import { useConfirm, type ConfirmOptions } from "@/components/common/ConfirmProvider";
import { Button, inputClass } from "@/components/ui/form";
import { StatusBadge } from "./StatusBadge";

export function ListingActions({ listing }: { listing: ListingCardDTO }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState("");

  async function act(fn: () => Promise<unknown>, ask?: ConfirmOptions) {
    if (ask && !(await confirm(ask))) return;
    setBusy(true);
    setError(undefined);
    try {
      await fn();
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiClientError ? (Object.values(e.fieldErrors)[0]?.[0] ?? e.message) : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const btn = "rounded-md px-2 py-1 text-xs font-semibold hover:bg-surface disabled:opacity-50";
  const archive = listing.archive;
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
          <Link
            href={`/dashboard/listings/${listing.id}/edit`}
            className={listing.status === "DRAFT" ? `${btn} bg-brand text-white hover:bg-brand-700` : btn}
          >
            {listing.status === "DRAFT" ? "Continue" : "Edit"}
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
          {archive && !archive.requestedAt && !asking && (
            <button className={`${btn} bg-brand text-white hover:bg-brand-700`} onClick={() => setAsking(true)}>
              Ask to repost
            </button>
          )}
          {/* Only an admin can delete an archived ad. */}
          {!archive && (
            <button
              className={`${btn} text-red-600`}
              disabled={busy}
              onClick={() =>
                act(() => api(`/listings/${listing.id}`, { method: "DELETE" }), {
                  title: `Delete this ${listing.status === "DRAFT" ? "draft" : "ad"} permanently?`,
                  text: "This can't be undone.",
                  action: "Delete",
                  danger: true,
                })
              }
            >
              Delete
            </button>
          )}
        </div>
      </div>
      {listing.status === "REJECTED" && listing.rejectionReason && (
        <p className="text-xs text-red-600">Reason: {listing.rejectionReason}</p>
      )}
      {archive && (
        <div className="space-y-1 text-xs text-muted">
          <p>Archived by our team{archive.reason && <>: <span className="text-foreground">{archive.reason}</span></>}</p>
          {archive.declineReason && (
            <p className="text-red-600 dark:text-red-300">Request declined: {archive.declineReason}</p>
          )}
          {archive.requestedAt && (
            <p className="font-medium text-foreground">You asked to repost this ad. We&apos;ll review your request soon.</p>
          )}
        </div>
      )}
      {asking && archive && !archive.requestedAt && (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            void act(async () => {
              await api(`/listings/${listing.id}/repost-request`, { method: "POST", json: { message } });
              setAsking(false);
              setMessage("");
            });
          }}
        >
          <textarea
            className={inputClass}
            rows={3}
            maxLength={500}
            required
            autoFocus
            aria-label="Why should this ad go back up?"
            placeholder="Why should this ad go back up? Say what you fixed."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <div className="flex gap-2">
            <Button type="submit" className="flex-1 py-1.5" loading={busy}>Send request</Button>
            <Button type="button" variant="secondary" className="py-1.5" onClick={() => setAsking(false)}>Cancel</Button>
          </div>
        </form>
      )}
      {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}
    </div>
  );
}
