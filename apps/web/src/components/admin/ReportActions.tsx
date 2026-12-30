"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiClientError } from "@/lib/api";
import { AlertPopup } from "@/components/common/AlertPopup";
import { useConfirm, type ConfirmOptions } from "@/components/common/ConfirmProvider";
import { Button } from "@/components/ui/form";

export function ReportActions({ reportId }: { reportId: string }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function resolve(body: { status: "RESOLVED" | "DISMISSED"; rejectListing?: boolean; note?: string }, ask?: ConfirmOptions) {
    if (ask && !(await confirm(ask))) return;
    setBusy(true);
    setError(undefined);
    try {
      await api(`/admin/reports/${reportId}`, { method: "PATCH", json: body });
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Couldn't save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex shrink-0 flex-wrap gap-2">
      <Button
        variant="danger"
        className="py-1.5"
        disabled={busy}
        onClick={() =>
          resolve(
            { status: "RESOLVED", rejectListing: true, note: "Removed after user reports" },
            {
              title: "Take this ad down?",
              text: "The owner will see it as rejected and can edit it to resubmit.",
              action: "Remove ad",
              danger: true,
            },
          )
        }
      >
        Remove ad
      </Button>
      <Button variant="secondary" className="py-1.5" disabled={busy} onClick={() => resolve({ status: "RESOLVED" })}>
        Resolved
      </Button>
      <Button variant="ghost" className="py-1.5" disabled={busy} onClick={() => resolve({ status: "DISMISSED" })}>
        Dismiss
      </Button>
      {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}
    </div>
  );
}
