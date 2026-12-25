"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/form";
import { cn } from "@/lib/utils";

/** The big "make the website free" button. */
export function FeeSwitch({ feesEnabled }: { feesEnabled: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function toggle() {
    const msg = feesEnabled
      ? "Make BachelorNest free for everyone?\n\n• Landlords post ads without paying\n• Every logged-in user sees landlords' phone and address\n• Ads waiting for payment move on (new ones to review, reposts straight back live)"
      : "Turn fees back on?\n\n• New ads and reposts need a payment\n• Contact details need a contact pass";
    if (!window.confirm(msg)) return;
    setBusy(true);
    setError(undefined);
    try {
      await api("/super-admin/settings", { method: "PATCH", json: { feesEnabled: !feesEnabled } });
      router.refresh();
    } catch {
      setError("Couldn't save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-2xl border-2 p-5 sm:flex-row sm:items-center",
        feesEnabled ? "border-amber-300 bg-amber-50 dark:bg-amber-950/30" : "border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30",
      )}
    >
      <div className="flex-1">
        <p className="text-sm font-medium text-muted">Website mode</p>
        <p className="text-xl font-bold">{feesEnabled ? "💳 Paid — fees are ON" : "🎉 Free — no fees"}</p>
        <p className="text-sm text-muted">
          {feesEnabled
            ? "Landlords pay per ad; tenants buy a contact pass to see phone numbers and addresses."
            : "Everyone posts and sees contact details for free."}
        </p>
        {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
      </div>
      <Button
        onClick={toggle}
        loading={busy}
        variant={feesEnabled ? "primary" : "secondary"}
        className={cn("px-6 py-3 text-base", feesEnabled && "bg-emerald-600 hover:bg-emerald-700")}
      >
        {feesEnabled ? "Make website free" : "Turn fees on"}
      </Button>
    </div>
  );
}
