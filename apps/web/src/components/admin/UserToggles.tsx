"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiClientError } from "@/lib/api";
import { AlertPopup } from "@/components/common/AlertPopup";
import { useConfirm, type ConfirmOptions } from "@/components/common/ConfirmProvider";

export function UserToggles({ userId, isBanned }: { userId: string; isBanned: boolean }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function patch(data: { isBanned: boolean }, ask?: ConfirmOptions) {
    if (ask && !(await confirm(ask))) return;
    setBusy(true);
    setError(undefined);
    try {
      await api(`/admin/users/${userId}`, { method: "PATCH", json: data });
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Couldn't save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const btn = "rounded-md border border-border px-2 py-1 text-xs font-semibold hover:bg-surface disabled:opacity-50";
  return (
    <div className="flex gap-1.5 whitespace-nowrap">
      <button
        className={`${btn} ${isBanned ? "" : "text-red-600"}`}
        disabled={busy}
        onClick={() =>
          patch(
            { isBanned: !isBanned },
            isBanned
              ? undefined
              : { title: "Ban this user?", text: "They will be logged out and all their ads archived.", action: "Ban", danger: true },
          )
        }
      >
        {isBanned ? "Unban" : "Ban"}
      </button>
      {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}
    </div>
  );
}
