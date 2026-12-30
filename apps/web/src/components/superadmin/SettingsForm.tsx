"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SiteSettingsDTO } from "@bachelornest/shared";
import { api, ApiClientError } from "@/lib/api";
import { AlertPopup } from "@/components/common/AlertPopup";
import { Alert, Button, Field, inputClass } from "@/components/ui/form";

export function SettingsForm({ settings }: { settings: SiteSettingsDTO }) {
  const router = useRouter();
  const [f, setF] = useState({
    adFeeBdt: String(settings.adFeeBdt),
    passFeeBdt: String(settings.passFeeBdt),
    passDays: String(settings.passDays),
    bkashNumber: settings.bkashNumber,
    nagadNumber: settings.nagadNumber,
  });
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string }>();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMsg(undefined);
    try {
      await api("/super-admin/settings", { method: "PATCH", json: f });
      setMsg({ kind: "success", text: "Saved." });
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrors(Object.fromEntries(Object.entries(err.fieldErrors).map(([k, v]) => [k, v[0] ?? ""])));
        setMsg({ kind: "error", text: Object.values(err.fieldErrors)[0]?.[0] ?? err.message });
      } else setMsg({ kind: "error", text: "Network error" });
    } finally {
      setBusy(false);
    }
  }

  const noNumbers = !settings.bkashNumber && !settings.nagadNumber;

  return (
    <form onSubmit={save} className="space-y-4 rounded-2xl border border-border bg-background p-5 shadow-card" noValidate>
      {noNumbers && <Alert>Add at least one bKash or Nagad number — until then nobody can pay.</Alert>}
      {msg && <AlertPopup kind={msg.kind} onClose={() => setMsg(undefined)}>{msg.text}</AlertPopup>}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Ad post fee (৳ per 30 days)" htmlFor="adFeeBdt" error={errors.adFeeBdt}>
          <input id="adFeeBdt" type="number" min={1} className={inputClass} value={f.adFeeBdt} onChange={set("adFeeBdt")} />
        </Field>
        <Field label="Contact pass fee (৳)" htmlFor="passFeeBdt" error={errors.passFeeBdt}>
          <input id="passFeeBdt" type="number" min={1} className={inputClass} value={f.passFeeBdt} onChange={set("passFeeBdt")} />
        </Field>
        <Field label="Contact pass length (days)" htmlFor="passDays" error={errors.passDays}>
          <input id="passDays" type="number" min={1} max={365} className={inputClass} value={f.passDays} onChange={set("passDays")} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="bKash number people send money to" htmlFor="bkashNumber" error={errors.bkashNumber} hint="Leave empty to turn bKash off">
          <input id="bkashNumber" inputMode="tel" className={inputClass} value={f.bkashNumber} onChange={set("bkashNumber")} placeholder="01XXXXXXXXX" />
        </Field>
        <Field label="Nagad number people send money to" htmlFor="nagadNumber" error={errors.nagadNumber} hint="Leave empty to turn Nagad off">
          <input id="nagadNumber" inputMode="tel" className={inputClass} value={f.nagadNumber} onChange={set("nagadNumber")} placeholder="01XXXXXXXXX" />
        </Field>
      </div>
      <Button type="submit" loading={busy}>
        Save settings
      </Button>
    </form>
  );
}
