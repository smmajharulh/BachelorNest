"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { AlertPopup } from "@/components/common/AlertPopup";
import { useConfirm } from "@/components/common/ConfirmProvider";
import { Button } from "@/components/ui/form";
import { cn } from "@/lib/utils";

/** The big "make the website free" button. */
export function FeeSwitch({ feesEnabled }: { feesEnabled: boolean }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function toggle() {
    const effects = feesEnabled
      ? [
          "Landlords post ads without paying",
          "Every logged-in user sees landlords' phone and address",
          "Ads waiting for payment move on (new ones to review, reposts straight back live)",
        ]
      : ["New ads and reposts need a payment", "Contact details need a contact pass"];
    const yes = await confirm({
      title: feesEnabled ? "Make BachelorNest free for everyone?" : "Turn fees back on?",
      text: (
        <ul className="list-disc space-y-1 pl-4">
          {effects.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      ),
      action: feesEnabled ? "Make it free" : "Turn fees on",
    });
    if (!yes) return;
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
        {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}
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
