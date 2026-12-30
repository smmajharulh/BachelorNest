"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Role } from "@bachelornest/shared";
import { api, ApiClientError } from "@/lib/api";
import { AlertPopup } from "@/components/common/AlertPopup";
import { useConfirm, usePrompt, type ConfirmOptions } from "@/components/common/ConfirmProvider";

type Editable = "TENANT" | "LANDLORD" | "ADMIN";

export function UserControls({
  userId,
  name,
  role,
  isBanned,
  isVerifiedOwner,
}: {
  userId: string;
  name: string;
  role: Role;
  isBanned: boolean;
  isVerifiedOwner: boolean;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function patch(data: { role?: Editable; isBanned?: boolean; isVerifiedOwner?: boolean }, ask?: ConfirmOptions) {
    if (ask && !(await confirm(ask))) return router.refresh();
    setBusy(true);
    setError(undefined);
    try {
      await api(`/super-admin/users/${userId}`, { method: "PATCH", json: data });
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  function changeRole(next: Editable) {
    if (next === role) return;
    const ask: ConfirmOptions | undefined =
      next === "ADMIN"
        ? { title: `Make ${name} an admin?`, text: "They can moderate ads, check payments and ban users.", action: "Make admin" }
        : role === "ADMIN"
          ? { title: `Remove admin rights from ${name}?`, text: `They become a ${next.toLowerCase()}.`, action: "Remove rights", danger: true }
          : undefined;
    void patch({ role: next }, ask);
  }

  const btn = "rounded-md border border-border px-2 py-1 text-xs font-semibold hover:bg-surface disabled:opacity-50";
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-1.5 whitespace-nowrap">
        <select
          aria-label={`Role of ${name}`}
          className="rounded-md border border-border bg-background px-1.5 py-1 text-xs font-semibold"
          value={role}
          disabled={busy}
          onChange={(e) => changeRole(e.target.value as Editable)}
        >
          <option value="TENANT">Tenant</option>
          <option value="LANDLORD">Landlord</option>
          <option value="ADMIN">Admin</option>
        </select>
        <button className={btn} disabled={busy} onClick={() => patch({ isVerifiedOwner: !isVerifiedOwner })}>
          {isVerifiedOwner ? "Unverify" : "Verify"}
        </button>
        <button
          className={`${btn} ${isBanned ? "" : "text-red-600"}`}
          disabled={busy}
          onClick={() =>
            patch(
              { isBanned: !isBanned },
              isBanned
                ? undefined
                : { title: `Ban ${name}?`, text: "They are logged out everywhere and all their ads are archived.", action: "Ban", danger: true },
            )
          }
        >
          {isBanned ? "Unban" : "Ban"}
        </button>
      </div>
      {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}
    </div>
  );
}

/** Shows the account's Google email; lets the super admin set it so the person can sign in with Google. */
export function EmailControl({ userId, name, email, linked }: { userId: string; name: string; email: string | null; linked: boolean }) {
  const router = useRouter();
  const prompt = usePrompt();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function edit() {
    const next = await prompt({
      title: `Google email for ${name}`,
      text: "They can sign in with this Google account. Leave it empty to remove it.",
      action: "Save",
      input: { label: "Email", type: "email", value: email ?? "" },
    });
    if (next === null || next.trim() === (email ?? "")) return;
    setBusy(true);
    setError(undefined);
    try {
      await api(`/super-admin/users/${userId}`, { method: "PATCH", json: { email: next.trim() } });
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiClientError ? (Object.values(e.fieldErrors)[0]?.[0] ?? e.message) : "Failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 whitespace-nowrap">
      <span className={email ? "" : "text-muted"}>{email ?? "—"}</span>
      {email && (
        <span
          title={linked ? "Has signed in with Google" : "Links on first Google sign-in"}
          className={linked ? "rounded bg-emerald-100 px-1 text-xs text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200" : "rounded bg-slate-200 px-1 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300"}
        >
          {linked ? "linked" : "not yet"}
        </span>
      )}
      <button className="text-xs font-semibold text-brand-700 hover:underline disabled:opacity-50" disabled={busy} onClick={edit}>
        {email ? "Change" : "Set"}
      </button>
      {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}
    </div>
  );
}
