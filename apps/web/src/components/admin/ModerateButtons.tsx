"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ListingStatus, ModerateListingInput } from "@bachelornest/shared";
import { api, ApiClientError } from "@/lib/api";
import { AlertPopup } from "@/components/common/AlertPopup";
import { Button } from "@/components/ui/form";

type ReasonAction = Exclude<ModerateListingInput["action"], "APPROVE">;

/** Actions that need a reason, which the ad's owner sees. */
const REASON_FORMS: Record<ReasonAction, { submit: string; quick: string[] }> = {
  REJECT: {
    submit: "Reject",
    quick: [
      "Photos are missing or unclear",
      "Looks like a duplicate ad",
      "Rent or details look misleading",
      "Not a bachelor-friendly rental",
    ],
  },
  ARCHIVE: {
    submit: "Archive ad",
    quick: [
      "The place is no longer available",
      "Looks like a duplicate ad",
      "We got complaints about this ad",
      "This ad breaks our rules",
    ],
  },
  DECLINE_REPOST: {
    submit: "Decline request",
    quick: ["The problem with this ad isn't fixed yet", "We couldn't confirm the place is available", "This ad breaks our rules"],
  },
};

export function ModerateButtons({
  listingId,
  status,
  repostRequested = false,
}: {
  listingId: string;
  status: ListingStatus;
  /** The owner of this archived ad is waiting for an answer. */
  repostRequested?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<ReasonAction | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();

  async function send(body: ModerateListingInput) {
    setBusy(true);
    setError(undefined);
    try {
      await api(`/admin/listings/${listingId}`, { method: "PATCH", json: body });
      setAsking(null);
      setReason("");
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiClientError ? (Object.values(e.fieldErrors)[0]?.[0] ?? e.message) : "Failed");
    } finally {
      setBusy(false);
    }
  }

  const open = (action: ReasonAction) => {
    setReason("");
    setError(undefined);
    setAsking(action);
  };

  if (asking) {
    const form = REASON_FORMS[asking];
    return (
      <div className="w-full space-y-2 sm:w-72">
        <select aria-label="Quick reason" className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none" value="" onChange={(e) => setReason(e.target.value)}>
          <option value="">Quick reason…</option>
          {form.quick.map((r) => <option key={r}>{r}</option>)}
        </select>
        <textarea
          className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none"
          rows={2}
          aria-label="Reason shown to the owner"
          placeholder="Reason shown to the owner"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}
        <div className="flex gap-2">
          <Button variant="danger" className="flex-1 py-1.5" loading={busy} onClick={() => send({ action: asking, reason })}>
            {form.submit}
          </Button>
          <Button variant="secondary" className="py-1.5" onClick={() => setAsking(null)}>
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
            {status !== "ARCHIVED" ? "Approve" : repostRequested ? "Allow repost" : "Put back"}
          </Button>
        )}
        {status === "ARCHIVED" && repostRequested && (
          <Button variant="secondary" className="py-1.5" disabled={busy} onClick={() => open("DECLINE_REPOST")}>
            Decline
          </Button>
        )}
        {status !== "REJECTED" && status !== "ARCHIVED" && (
          <Button variant="secondary" className="py-1.5" disabled={busy} onClick={() => open("REJECT")}>
            Reject
          </Button>
        )}
        {status !== "ARCHIVED" && (
          <Button variant="secondary" className="py-1.5" disabled={busy} onClick={() => open("ARCHIVE")}>
            Archive
          </Button>
        )}
      </div>
      {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}
    </div>
  );
}
