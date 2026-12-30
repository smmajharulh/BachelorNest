"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserRound } from "lucide-react";
import { GENDERS, GENDER_LABELS, type Gender, type GenderPref } from "@bachelornest/shared";
import { api, ApiClientError } from "@/lib/api";
import { useI18n } from "@/i18n/client";
import { AlertPopup } from "@/components/common/AlertPopup";

export const genderGateText = {
  en: {
    needTitle: "Set your gender to see this ad's details",
    needText: (forWho: string) => `This ad is for ${forWho} tenants only. Tell us your gender once — it's saved privately in your profile.`,
    mismatchTitle: (forWho: string) => `This ad is for ${forWho} tenants only`,
    mismatchText: "Your profile has a different gender, so this ad can't be opened from your account.",
    browse: "See ads that suit you",
    changeHint: "Set the wrong gender? Change it in your profile.",
    error: "Couldn't save. Please try again.",
    male: "male",
    female: "female",
  },
  bn: {
    needTitle: "বিস্তারিত দেখতে আপনার লিঙ্গ সেট করুন",
    needText: (forWho: string) => `এই বিজ্ঞাপনটি শুধু ${forWho} ভাড়াটিয়াদের জন্য। একবার আপনার লিঙ্গ জানান — এটি আপনার প্রোফাইলে গোপনে সংরক্ষিত থাকবে।`,
    mismatchTitle: (forWho: string) => `এই বিজ্ঞাপনটি শুধু ${forWho} ভাড়াটিয়াদের জন্য`,
    mismatchText: "আপনার প্রোফাইলে ভিন্ন লিঙ্গ দেওয়া আছে, তাই এই অ্যাকাউন্ট থেকে বিজ্ঞাপনটি খোলা যাবে না।",
    browse: "আপনার উপযোগী বিজ্ঞাপন দেখুন",
    changeHint: "ভুল লিঙ্গ সেট করেছেন? প্রোফাইলে পরিবর্তন করুন।",
    error: "সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।",
    male: "ছেলে",
    female: "মেয়ে",
  },
};

/** Shown instead of the whole ad when it's only for the other gender (see genderGate in shared). */
export function GenderMismatchNotice({ adPref }: { adPref: GenderPref }) {
  const { locale } = useI18n();
  const t = genderGateText[locale];
  const other = adPref === "MALE" ? "FEMALE" : "MALE";
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:py-24">
      <div className="space-y-4 rounded-2xl border border-border bg-surface/60 px-6 py-12 text-center shadow-card">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
          <UserRound className="size-7" aria-hidden />
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight">{t.mismatchTitle(adPref === "MALE" ? t.male : t.female)}</h1>
        <p className="text-muted">{t.mismatchText}</p>
        <Link href={`/listings?gender=${other}`} className="inline-flex items-center justify-center rounded-xl bg-brand px-6 py-3 font-semibold text-white shadow-brand transition-all hover:-translate-y-px hover:bg-brand-700">
          {t.browse}
        </Link>
        <Link href="/dashboard/profile" className="block text-sm text-muted underline underline-offset-2">
          {t.changeHint}
        </Link>
      </div>
    </div>
  );
}

/** Shown instead of the contact box until the viewer has set their gender. */
export function GenderGateBox({ adPref }: { adPref: GenderPref }) {
  const router = useRouter();
  const { locale } = useI18n();
  const t = genderGateText[locale];
  const forWho = adPref === "MALE" ? t.male : t.female;
  const [saving, setSaving] = useState<Gender>();
  const [error, setError] = useState<string>();

  async function choose(gender: Gender) {
    setSaving(gender);
    setError(undefined);
    try {
      await api("/users/me", { method: "PATCH", json: { gender } });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t.error);
      setSaving(undefined);
    }
  }

  return (
    <div className="mt-4 space-y-3 rounded-xl border border-dashed border-brand/50 bg-brand-50 p-4 text-sm dark:bg-brand-900/30">
      <p className="flex items-center gap-1.5 font-semibold">
        <UserRound className="size-4" aria-hidden /> {t.needTitle}
      </p>
      <p className="text-muted">{t.needText(forWho)}</p>
      {error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}
      <div className="grid gap-2">
        {GENDERS.map((g) => (
          <button
            key={g}
            type="button"
            disabled={!!saving}
            onClick={() => void choose(g)}
            className="rounded-xl border border-border bg-background py-2.5 font-semibold shadow-card transition-colors hover:border-brand hover:text-brand-700 disabled:opacity-60"
          >
            {saving === g ? "…" : GENDER_LABELS[g][locale]}
          </button>
        ))}
      </div>
    </div>
  );
}
