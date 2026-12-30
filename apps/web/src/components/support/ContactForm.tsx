"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquareWarning, Smartphone } from "lucide-react";
import type { SupportType } from "@bachelornest/shared";
import { api, ApiClientError } from "@/lib/api";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { AlertPopup } from "@/components/common/AlertPopup";
import { Button, Field, inputClass } from "@/components/ui/form";

const L = {
  en: {
    legend: "What do you need?",
    PROBLEM: "Report a problem",
    PHONE_CHANGE: "Change my number",
    message: "What went wrong?",
    messageHint: "At least 10 characters. Say which page or ad it happened on.",
    current: "Current number",
    newPhone: "New number",
    reason: "Reason (optional)",
    review: "We review every number change before it goes live.",
    send: "Send",
    sentPROBLEM: "Thanks! Our team will look into it.",
    sentPHONE_CHANGE: "Request sent. Your number stays the same until we approve it.",
  },
  bn: {
    legend: "আপনার কী দরকার?",
    PROBLEM: "সমস্যা জানান",
    PHONE_CHANGE: "নম্বর পরিবর্তন",
    message: "কী সমস্যা হয়েছে?",
    messageHint: "অন্তত ১০ অক্ষর। কোন পেজ বা বিজ্ঞাপনে হয়েছে তা লিখুন।",
    current: "বর্তমান নম্বর",
    newPhone: "নতুন নম্বর",
    reason: "কারণ (ঐচ্ছিক)",
    review: "প্রতিটি নম্বর পরিবর্তন আমরা যাচাই করে তারপর কার্যকর করি।",
    send: "পাঠান",
    sentPROBLEM: "ধন্যবাদ! আমাদের টিম বিষয়টি দেখবে।",
    sentPHONE_CHANGE: "অনুরোধ পাঠানো হয়েছে। আমরা অনুমোদন না করা পর্যন্ত আপনার নম্বর একই থাকবে।",
  },
};

const OPTIONS = [
  { type: "PROBLEM", icon: MessageSquareWarning },
  { type: "PHONE_CHANGE", icon: Smartphone },
] as const;

export function ContactForm({ phone, initialType }: { phone: string; initialType: SupportType }) {
  const router = useRouter();
  const { t: dict, locale } = useI18n();
  const t = L[locale];
  const [type, setType] = useState<SupportType>(initialType);
  const [message, setMessage] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [result, setResult] = useState<{ kind: "success" | "error"; text: string }>();
  const isPhone = type === "PHONE_CHANGE";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setResult(undefined);
    try {
      await api("/support", { method: "POST", json: { type, message, ...(isPhone ? { newPhone } : {}) } });
      setResult({ kind: "success", text: t[`sent${type}`] });
      setMessage("");
      setNewPhone("");
      router.refresh(); // shows it under "Your recent requests"
    } catch (err) {
      if (err instanceof ApiClientError) setErrors(err.fieldErrors);
      setResult({ kind: "error", text: err instanceof ApiClientError ? (Object.values(err.fieldErrors)[0]?.[0] ?? err.message) : dict.common.networkError });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl border border-border bg-background p-5 shadow-card sm:p-6">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{t.legend}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {OPTIONS.map(({ type: value, icon: Icon }) => (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm font-semibold transition-colors has-focus-visible:ring-4 has-focus-visible:ring-brand/20",
                type === value ? "border-brand bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100" : "border-border hover:bg-surface",
              )}
            >
              <input
                type="radio"
                name="type"
                value={value}
                checked={type === value}
                onChange={() => {
                  setType(value);
                  setErrors({});
                  setResult(undefined);
                }}
                className="sr-only"
              />
              <Icon className="size-5 shrink-0" aria-hidden /> {t[value]}
            </label>
          ))}
        </div>
      </fieldset>

      {isPhone && (
        <>
          <Field label={t.current} htmlFor="currentPhone">
            <input id="currentPhone" className={inputClass} value={phone} disabled />
          </Field>
          <Field label={t.newPhone} htmlFor="newPhone" error={errors.newPhone?.[0]} hint={t.review}>
            <input
              id="newPhone"
              type="tel"
              inputMode="tel"
              maxLength={17}
              required
              placeholder="01XXXXXXXXX"
              className={inputClass}
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
            />
          </Field>
        </>
      )}

      <Field
        label={isPhone ? t.reason : t.message}
        htmlFor="message"
        error={errors.message?.[0]}
        hint={isPhone ? undefined : t.messageHint}
      >
        <textarea
          id="message"
          rows={isPhone ? 3 : 5}
          minLength={isPhone ? undefined : 10}
          maxLength={1000}
          required={!isPhone}
          className={inputClass}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </Field>

      {result && <AlertPopup kind={result.kind} onClose={() => setResult(undefined)}>{result.text}</AlertPopup>}
      <Button type="submit" loading={busy} className="w-full sm:w-auto">
        {t.send}
      </Button>
    </form>
  );
}
