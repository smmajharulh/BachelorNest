"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useConfirm, type ConfirmOptions } from "@/components/common/ConfirmProvider";

export function UserToggles({ userId, isBanned }: { userId: string; isBanned: boolean }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);

  async function patch(data: { isBanned: boolean }, ask?: ConfirmOptions) {
    if (ask && !(await confirm(ask))) return;
    setBusy(true);
    try {
      await api(`/admin/users/${userId}`, { method: "PATCH", json: data });
      router.refresh();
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
    </div>
  );
}
