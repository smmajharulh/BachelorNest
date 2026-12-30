"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PaymentMethod, PaymentPurpose, SiteSettingsDTO } from "@bachelornest/shared";
import { api, ApiClientError } from "@/lib/api";
import { useI18n } from "@/i18n/client";
import { formatBdt } from "@/lib/utils";
import { AlertPopup } from "@/components/common/AlertPopup";
import { Alert, Button, Field, inputClass } from "@/components/ui/form";
import { cn } from "@/lib/utils";

const L = {
  en: {
    step1: "1. Send money",
    send: (amount: string, number: string, app: string) => `Open ${app} → Send Money → ${number} → ${amount}`,
    reference: "Reference: your phone number",
    step2: "2. Tell us the payment",
    method: "Paid with",
    sender: "Your bKash/Nagad number",
    trx: "Transaction ID (TrxID)",
    trxHint: "It's in the SMS / app receipt, e.g. 9FK3L2M8QX",
    submit: "Submit payment",
    done: "Thanks! We'll check your payment shortly — usually within a few hours.",
    notOpen: "Online payment isn't set up yet. Please contact us.",
    fix: "Please fix the highlighted fields.",
    failed: "Something went wrong. Please try again.",
  },
  bn: {
    step1: "১. টাকা পাঠান",
    send: (amount: string, number: string, app: string) => `${app} খুলুন → Send Money → ${number} → ${amount}`,
    reference: "রেফারেন্স: আপনার ফোন নম্বর",
    step2: "২. পেমেন্টের তথ্য দিন",
    method: "যেভাবে পাঠিয়েছেন",
    sender: "আপনার বিকাশ/নগদ নম্বর",
    trx: "ট্রানজেকশন আইডি (TrxID)",
    trxHint: "SMS বা অ্যাপের রসিদে আছে, যেমন 9FK3L2M8QX",
    submit: "পেমেন্ট জমা দিন",
    done: "ধন্যবাদ! আমরা শিগগিরই আপনার পেমেন্ট যাচাই করব — সাধারণত কয়েক ঘণ্টার মধ্যে।",
    notOpen: "অনলাইন পেমেন্ট এখনো চালু হয়নি। অনুগ্রহ করে আমাদের সাথে যোগাযোগ করুন।",
    fix: "চিহ্নিত ঘরগুলো ঠিক করুন।",
    failed: "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।",
  },
};

const APP: Record<PaymentMethod, string> = { BKASH: "bKash", NAGAD: "Nagad" };

export function PaymentForm({
  purpose,
  listingId,
  amount,
  settings,
  defaultPhone,
}: {
  purpose: PaymentPurpose;
  listingId?: string;
  amount: number;
  settings: SiteSettingsDTO;
  defaultPhone: string;
}) {
  const router = useRouter();
  const { locale } = useI18n();
  const t = L[locale];
  const methods = (["BKASH", "NAGAD"] as const).filter((m) => (m === "BKASH" ? settings.bkashNumber : settings.nagadNumber));
  const [method, setMethod] = useState<PaymentMethod | undefined>(methods[0]);
  const [senderPhone, setSenderPhone] = useState(defaultPhone);
  const [trxId, setTrxId] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [done, setDone] = useState(false);
  const [showDone, setShowDone] = useState(true);

  if (!method) return <Alert kind="info">{t.notOpen}</Alert>;
  if (done)
    return (
      <>
        <Alert kind="success">{t.done}</Alert>
        {showDone && (
          <AlertPopup
            kind="success"
            onClose={() => {
              setShowDone(false);
              // Not earlier: the refreshed page has no payment form, which would take this pop-up with it.
              router.refresh();
            }}
          >
            {t.done}
          </AlertPopup>
        )}
      </>
    );

  const number = method === "BKASH" ? settings.bkashNumber : settings.nagadNumber;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError(undefined);
    try {
      await api("/payments", { method: "POST", json: { purpose, listingId, method, senderPhone, trxId } });
      setDone(true);
    } catch (err) {
      if (err instanceof ApiClientError) {
        const fe = Object.fromEntries(Object.entries(err.fieldErrors).map(([k, v]) => [k, v[0] ?? ""]));
        setErrors(fe);
        setFormError(Object.keys(fe).length ? t.fix : err.message);
      } else setFormError(t.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <div className="space-y-2 rounded-xl bg-surface p-4">
        <p className="font-semibold">{t.step1}</p>
        {methods.length > 1 && (
          <div className="flex gap-2">
            {methods.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-sm font-medium",
                  m === method ? "border-brand bg-brand text-white" : "border-border bg-background hover:border-brand",
                )}
              >
                {APP[m]}
              </button>
            ))}
          </div>
        )}
        <p className="text-sm">{t.send(formatBdt(amount, locale), number, APP[method])}</p>
        <p className="font-mono text-2xl font-bold tracking-wide">{number}</p>
        <p className="text-xs text-muted">{t.reference}</p>
      </div>

      <div className="space-y-4">
        <p className="font-semibold">{t.step2}</p>
        {formError && <AlertPopup onClose={() => setFormError(undefined)}>{formError}</AlertPopup>}
        <Field label={t.sender} htmlFor="senderPhone" error={errors.senderPhone}>
          <input id="senderPhone" inputMode="tel" className={inputClass} value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} />
        </Field>
        <Field label={t.trx} htmlFor="trxId" error={errors.trxId} hint={t.trxHint}>
          <input
            id="trxId"
            className={cn(inputClass, "font-mono uppercase")}
            value={trxId}
            onChange={(e) => setTrxId(e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
        </Field>
        <Button type="submit" loading={busy} className="w-full">
          {t.submit} · {formatBdt(amount, locale)}
        </Button>
      </div>
    </form>
  );
}
