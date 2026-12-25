"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export function UserToggles({
  userId,
  isBanned,
  isVerifiedOwner,
}: {
  userId: string;
  isBanned: boolean;
  isVerifiedOwner: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function patch(data: { isBanned?: boolean; isVerifiedOwner?: boolean }, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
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
      <button className={btn} disabled={busy} onClick={() => patch({ isVerifiedOwner: !isVerifiedOwner })}>
        {isVerifiedOwner ? "Unverify" : "Verify owner"}
      </button>
      <button
        className={`${btn} ${isBanned ? "" : "text-red-600"}`}
        disabled={busy}
        onClick={() =>
          patch(
            { isBanned: !isBanned },
            isBanned ? undefined : "Ban this user? They will be logged out and their live ads hidden.",
          )
        }
      >
        {isBanned ? "Unban" : "Ban"}
      </button>
    </div>
  );
}
