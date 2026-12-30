"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiClientError } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { getGoogleIdToken } from "@/lib/firebase";
import { useI18n } from "@/i18n/client";
import { AlertPopup } from "@/components/common/AlertPopup";
import { Alert, Button, Field, inputClass } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import { GENDERS, GENDER_LABELS, type Gender } from "@bachelornest/shared";

type LoginResult = { needsSignup: boolean; email?: string; name?: string | null };

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function GoogleLoginForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const L = t.login;
  const [idToken, setIdToken] = useState<string>();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"TENANT" | "LANDLORD">("TENANT");
  const [gender, setGender] = useState<Gender | "">("");
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  function done(isNew: boolean) {
    trackEvent(isNew ? "sign_up" : "login", { method: "google" });
    router.replace(nextPath);
    router.refresh();
  }

  async function continueWithGoogle() {
    setError(undefined);
    setLoading(true);
    try {
      const token = await getGoogleIdToken();
      if (!token) return; // popup closed
      const res = await api<LoginResult>("/auth/firebase", { method: "POST", json: { idToken: token } });
      if (!res.data.needsSignup) return done(false);
      setIdToken(token);
      setEmail(res.data.email ?? "");
      setName(res.data.name ?? "");
    } catch (e) {
      setError(
        e instanceof ApiClientError ? e.message : e instanceof Error && e.message === "POPUP_BLOCKED" ? L.popupBlocked : L.googleFailed,
      );
    } finally {
      setLoading(false);
    }
  }

  async function finishSignup(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    setLoading(true);
    try {
      await api<LoginResult>("/auth/firebase", { method: "POST", json: { idToken, name, phone, role, ...(gender ? { gender } : {}) } });
      done(true);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        // The Google token lasts an hour; start again if it ran out.
        setIdToken(undefined);
        setError(L.googleExpired);
      } else {
        setError(err instanceof ApiClientError ? (Object.values(err.fieldErrors)[0]?.[0] ?? err.message) : L.networkError);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5 rounded-3xl border border-border bg-background/95 p-6 shadow-float backdrop-blur sm:p-8">
      {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}

      {!idToken ? (
        <>
          <Button variant="secondary" onClick={continueWithGoogle} loading={loading} className="w-full py-3 text-base">
            {!loading && <GoogleLogo />} {L.google}
          </Button>
          <p className="text-center text-xs text-muted">{L.googleNote}</p>
        </>
      ) : (
        <form onSubmit={finishSignup} className="space-y-4" noValidate>
          <Alert kind="info">
            {L.signedInAs} <span className="font-semibold">{email}</span>. {L.welcome}
          </Alert>
          <Field label={L.name} htmlFor="name">
            <input id="name" autoComplete="name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
          </Field>
          <Field label={L.phone} htmlFor="phone" hint={L.phoneWhy}>
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="01XXXXXXXXX"
              className={inputClass}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              autoFocus
            />
          </Field>
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">{L.iAmHereTo}</legend>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["TENANT", L.findPlace, L.findPlaceSub],
                  ["LANDLORD", L.postAds, L.postAdsSub],
                ] as const
              ).map(([value, title, sub]) => (
                <label
                  key={value}
                  className={cn("cursor-pointer rounded-xl border p-3.5 text-sm transition-colors hover:border-brand-300 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand/20", role === value ? "border-brand bg-brand-50 dark:bg-brand-900/30" : "border-border")}
                >
                  <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} className="sr-only" />
                  <span className="block font-semibold">{title}</span>
                  <span className="text-xs text-muted">{sub}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {role === "TENANT" && (
            <Field
              label={locale === "bn" ? "লিঙ্গ" : "Gender"}
              htmlFor="gender"
              hint={locale === "bn" ? "কিছু বিজ্ঞাপন শুধু ছেলে বা শুধু মেয়েদের জন্য। এটি গোপন থাকে।" : "Some ads are for male or female tenants only. Kept private."}
            >
              <select id="gender" className={inputClass} value={gender} onChange={(e) => setGender(e.target.value as Gender | "")} required>
                <option value="">{locale === "bn" ? "বেছে নিন…" : "Select…"}</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>{GENDER_LABELS[g][locale]}</option>
                ))}
              </select>
            </Field>
          )}
          <Button type="submit" loading={loading} className="w-full">
            {L.createAccount}
          </Button>
          <button type="button" onClick={() => setIdToken(undefined)} className="w-full text-center text-sm text-muted hover:text-foreground">
            {L.useOtherGoogle}
          </button>
        </form>
      )}
    </div>
  );
}
