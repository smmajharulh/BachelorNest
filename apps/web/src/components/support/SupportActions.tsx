"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ResolveSupportRequestInput } from "@bachelornest/shared";
import { api, ApiClientError } from "@/lib/api";
import { AlertPopup } from "@/components/common/AlertPopup";
import { useConfirm } from "@/components/common/ConfirmProvider";
import { Button } from "@/components/ui/form";

/** Resolve / dismiss buttons. `endpoint` is the staff list the request belongs to. */
export function SupportActions({
  endpoint,
  id,
  resolveLabel,
  confirmText,
}: {
  endpoint: "/admin/support" | "/super-admin/phone-requests";
  id: string;
  resolveLabel: string;
  confirmText?: string;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function resolve(status: ResolveSupportRequestInput["status"]) {
    if (status === "RESOLVED" && confirmText && !(await confirm({ title: confirmText, action: resolveLabel }))) return;
    setBusy(true);
    setError(undefined);
    try {
      await api(`${endpoint}/${id}`, { method: "PATCH", json: { status } });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Couldn't save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="shrink-0 space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button className="py-1.5" disabled={busy} onClick={() => resolve("RESOLVED")}>
          {resolveLabel}
        </Button>
        <Button variant="ghost" className="py-1.5" disabled={busy} onClick={() => resolve("DISMISSED")}>
          Dismiss
        </Button>
      </div>
      {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}
    </div>
  );
}
