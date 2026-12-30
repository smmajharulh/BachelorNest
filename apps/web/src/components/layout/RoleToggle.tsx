"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { api, ApiClientError } from "@/lib/api";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

type SwitchableRole = "LANDLORD" | "TENANT";

/** LL | TN switch in the navbar. Not shown to staff, whose role is managed by the super admin. */
export function RoleToggle({ role }: { role: SwitchableRole }) {
  const router = useRouter();
  const { t } = useI18n();
  const [saving, setSaving] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [error, setError] = useState<string>();
  const busy = saving || refreshing;

  async function switchTo(next: SwitchableRole) {
    if (busy || next === role) return;
    setSaving(true);
    setError(undefined);
    try {
      await api("/users/me", { method: "PATCH", json: { role: next } });
      startRefresh(() => router.refresh());
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t.nav.roleError);
    } finally {
      setSaving(false);
    }
  }

  const options = [
    { value: "LANDLORD", short: "LL", label: t.nav.landlord },
    { value: "TENANT", short: "TN", label: t.nav.tenant },
  ] as const;

  return (
    <div className="relative">
      <div
        role="group"
        aria-label={t.nav.switchRole}
        aria-busy={busy}
        className={cn("flex rounded-xl border border-border bg-surface p-0.5 transition-opacity", busy && "opacity-60")}
      >
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => switchTo(o.value)}
            aria-pressed={role === o.value}
            aria-label={`${o.short} – ${o.label}`}
            title={o.label}
            className={cn(
              "grid h-8 min-w-8 place-items-center rounded-lg px-1.5 font-sans text-xs font-bold transition-colors sm:px-2",
              role === o.value ? "bg-brand text-white shadow-sm" : "text-muted hover:text-foreground",
            )}
          >
            {o.short}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="absolute top-full right-0 mt-2 w-56 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 shadow-card-hover dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
