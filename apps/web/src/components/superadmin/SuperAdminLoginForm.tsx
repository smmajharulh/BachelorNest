"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiClientError } from "@/lib/api";
import { AlertPopup } from "@/components/common/AlertPopup";
import { Button, Field, inputClass } from "@/components/ui/form";

/** Phone + password form, shared by /super-admin/login and /admin/login. */
export function SuperAdminLoginForm({
  endpoint = "/auth/super-admin/login",
  redirectTo = "/super-admin",
}: { endpoint?: string; redirectTo?: string } = {}) {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await api(endpoint, { method: "POST", json: { phone, password } });
      router.replace(redirectTo);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? (Object.values(err.fieldErrors)[0]?.[0] ?? err.message) : "Network error — try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border bg-background p-5 shadow-card" noValidate>
      {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}
      <Field label="Phone number" htmlFor="phone">
        <input id="phone" inputMode="tel" autoComplete="username" className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} />
      </Field>
      <Field label="Password" htmlFor="password">
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          className={inputClass}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      <Button type="submit" loading={busy} className="w-full">
        Sign in
      </Button>
    </form>
  );
}
