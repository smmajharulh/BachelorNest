"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiClientError } from "@/lib/api";
import { AlertPopup } from "@/components/common/AlertPopup";
import { useConfirm } from "@/components/common/ConfirmProvider";
import { Button } from "@/components/ui/form";

const QUICK = ["Transaction ID not found", "Amount doesn't match", "Transaction ID already used"];

export function PaymentReviewButtons({ paymentId, summary }: { paymentId: string; summary: string }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();

  async function send(body: { action: "APPROVE" } | { action: "REJECT"; note: string }) {
    if (
      body.action === "APPROVE" &&
      !(await confirm({
        title: `Approve ${summary}?`,
        text: "Only approve after you see this money in your bKash/Nagad account.",
        action: "Approve",
      }))
    )
      return;
    setBusy(true);
    setError(undefined);
    try {
      await api(`/admin/payments/${paymentId}`, { method: "PATCH", json: body });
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
        <select className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none" value="" onChange={(e) => setNote(e.target.value)}>
          <option value="">Quick reason…</option>
          {QUICK.map((r) => <option key={r}>{r}</option>)}
        </select>
        <textarea
          className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none"
          rows={2}
          placeholder="Reason shown to the user"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}
        <div className="flex gap-2">
          <Button variant="danger" className="flex-1 py-1.5" loading={busy} onClick={() => send({ action: "REJECT", note })}>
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
        <Button className="py-1.5" loading={busy} onClick={() => send({ action: "APPROVE" })}>
          Approve
        </Button>
        <Button variant="secondary" className="py-1.5" disabled={busy} onClick={() => setRejecting(true)}>
          Reject
        </Button>
      </div>
      {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}
    </div>
  );
}
