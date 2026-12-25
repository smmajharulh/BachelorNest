"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ListingStatus } from "@bachelornest/shared";
import { api, ApiClientError } from "@/lib/api";
import { Button } from "@/components/ui/form";

const QUICK_REASONS = [
  "Photos are missing or unclear",
  "Looks like a duplicate ad",
  "Rent or details look misleading",
  "Not a bachelor-friendly rental",
];

export function ModerateButtons({ listingId, status }: { listingId: string; status: ListingStatus }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();

  async function send(body: { action: "APPROVE" } | { action: "REJECT"; reason: string }) {
    setBusy(true);
    setError(undefined);
    try {
      await api(`/admin/listings/${listingId}`, { method: "PATCH", json: body });
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiClientError ? (Object.values(e.fieldErrors)[0]?.[0] ?? e.message) : "Failed");
    } finally {
      setBusy(false);
    }
  }

  if (rejecting) {
    return (
      <div className="w-full space-y-2 sm:w-72">
        <select className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none" value="" onChange={(e) => setReason(e.target.value)}>
          <option value="">Quick reason…</option>
          {QUICK_REASONS.map((r) => <option key={r}>{r}</option>)}
        </select>
        <textarea
          className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none"
          rows={2}
          placeholder="Reason shown to the owner"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="flex gap-2">
          <Button variant="danger" className="flex-1 py-1.5" loading={busy} onClick={() => send({ action: "REJECT", reason })}>
            Reject
          </Button>
          <Button variant="secondary" className="py-1.5" onClick={() => setRejecting(false)}>
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <div className="flex gap-2">
        {status !== "ACTIVE" && (
          <Button className="py-1.5" loading={busy} onClick={() => send({ action: "APPROVE" })}>
            Approve
          </Button>
        )}
        {status !== "REJECTED" && (
          <Button variant="secondary" className="py-1.5" disabled={busy} onClick={() => setRejecting(true)}>
            Reject
          </Button>
        )}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
