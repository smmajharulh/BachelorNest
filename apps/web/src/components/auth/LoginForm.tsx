"use client";

import { trackEvent } from "@/lib/analytics";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiClientError } from "@/lib/api";
import { AlertPopup } from "@/components/common/AlertPopup";
import { Alert, Button, Field, inputClass } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/client";

type Step = "phone" | "code" | "signup";

export function LoginForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const { t } = useI18n();
  const L = t.login;
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"TENANT" | "LANDLORD">("TENANT");
  const [devCode, setDevCode] = useState<string>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  async function run(fn: () => Promise<void>) {
    setError(undefined);
    setLoading(true);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof ApiClientError ? (Object.values(e.fieldErrors)[0]?.[0] ?? e.message) : L.networkError);
    } finally {
      setLoading(false);
    }
  }

  const sendCode = () =>
    run(async () => {
      const res = await api<{ devCode?: string }>("/auth/otp/send", { method: "POST", json: { phone } });
      setDevCode(res.data.devCode);
      setCode("");
      setStep("code");
    });

  const verify = (withProfile: boolean) =>
    run(async () => {
      const res = await api<{ needsSignup: boolean }>("/auth/otp/verify", {
        method: "POST",
        json: { phone, code, ...(withProfile ? { name, role } : {}) },
      });
      if (res.data.needsSignup) {
        setStep("signup");
        return;
      }
      trackEvent(withProfile ? "sign_up" : "login", { method: "phone_otp" });
      router.replace(nextPath);
      router.refresh();
    });

  return (
    <div className="space-y-5 rounded-3xl border border-border bg-background/95 p-6 shadow-float backdrop-blur sm:p-8">
      {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}

      {step === "phone" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendCode();
          }}
          className="space-y-4"
        >
          <Field label={L.phone} htmlFor="phone">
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
          <Button type="submit" loading={loading} className="w-full">
            {L.sendCode}
          </Button>
        </form>
      )}

      {step !== "phone" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void verify(step === "signup");
          }}
          className="space-y-4"
        >
          <p className="text-sm text-muted">
            {L.codeSentTo} <span className="font-semibold text-foreground">{phone}</span>.{" "}
            <button type="button" className="font-medium text-brand-700 underline" onClick={() => setStep("phone")}>
              {L.change}
            </button>
          </p>
          {devCode && (
            <Alert kind="info">
              {L.devCode} <strong className="font-mono">{devCode}</strong>
            </Alert>
          )}

          <Field label={L.code} htmlFor="code">
            <input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="\d{6}"
              className={cn(inputClass, "font-mono tracking-[0.5em]")}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              required
              autoFocus
              disabled={step === "signup"}
            />
          </Field>

          {step === "signup" && (
            <>
              <Alert kind="info">{L.welcome}</Alert>
              <Field label={L.name} htmlFor="name">
                <input
                  id="name"
                  autoComplete="name"
                  className={inputClass}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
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
                      className={cn(
                        "cursor-pointer rounded-xl border p-3.5 text-sm transition-colors hover:border-brand-300 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand/20",
                        role === value ? "border-brand bg-brand-50 dark:bg-brand-900/30" : "border-border",
                      )}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={value}
                        checked={role === value}
                        onChange={() => setRole(value)}
                        className="sr-only"
                      />
                      <span className="block font-semibold">{title}</span>
                      <span className="text-xs text-muted">{sub}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </>
          )}

          <Button type="submit" loading={loading} className="w-full">
            {step === "signup" ? L.createAccount : L.verify}
          </Button>
          {step === "code" && (
            <button
              type="button"
              onClick={() => void sendCode()}
              disabled={loading}
              className="w-full text-center text-sm text-muted hover:text-foreground"
            >
              {L.resend}
            </button>
          )}
        </form>
      )}
    </div>
  );
}
