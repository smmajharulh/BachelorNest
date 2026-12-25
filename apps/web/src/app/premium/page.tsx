import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, KeyRound, MapPin, Phone } from "lucide-react";
import { isStaff, type PaymentDTO } from "@bachelornest/shared";
import { requireUser } from "@/lib/auth";
import { serverApi } from "@/lib/server-api";
import { getSiteSettings } from "@/lib/settings";
import { getI18n } from "@/i18n/server";
import { formatBdt, formatDate, formatNumber } from "@/lib/utils";
import { Alert } from "@/components/ui/form";
import { PaymentForm } from "@/components/payments/PaymentForm";
import { PaymentHistory } from "@/components/payments/PaymentHistory";

export const metadata: Metadata = { title: "Contact pass", robots: { index: false } };

const L = {
  en: {
    title: "Contact pass",
    lead: (fee: string, days: string) => `See every landlord's phone number and full address for ${days} days — just ${fee}.`,
    perks: ["Call or WhatsApp landlords directly", "Full address of every place", "All ads, all blocks"],
    active: (date: string) => `Your pass is active until ${date}.`,
    extend: "Buy again any time — the new days are added on top.",
    waiting: "We got your payment and are checking it. Your pass starts as soon as it's approved.",
    free: "BachelorNest is free right now — every logged-in user can see contact details. No pass needed.",
    staff: "Your staff account already sees all contact details.",
    history: "Your payments",
    back: "Back to the ad",
    browse: "Browse places",
  },
  bn: {
    title: "কন্টাক্ট পাস",
    lead: (fee: string, days: string) => `${days} দিন সব বাড়িওয়ালার ফোন নম্বর ও পুরো ঠিকানা দেখুন — মাত্র ${fee}।`,
    perks: ["বাড়িওয়ালাকে সরাসরি কল বা হোয়াটসঅ্যাপ করুন", "প্রতিটি বাসার পুরো ঠিকানা", "সব বিজ্ঞাপন, সব ব্লক"],
    active: (date: string) => `আপনার পাস ${date} পর্যন্ত চালু আছে।`,
    extend: "যেকোনো সময় আবার কিনুন — নতুন দিনগুলো যোগ হবে।",
    waiting: "আপনার পেমেন্ট পেয়েছি, যাচাই চলছে। অনুমোদন হলেই পাস চালু হবে।",
    free: "BachelorNest এখন ফ্রি — লগ ইন করা সবাই যোগাযোগের তথ্য দেখতে পারেন। পাস লাগবে না।",
    staff: "আপনার স্টাফ অ্যাকাউন্টে সব যোগাযোগের তথ্য দেখা যায়।",
    history: "আপনার পেমেন্ট",
    back: "বিজ্ঞাপনে ফিরে যান",
    browse: "বাসা খুঁজুন",
  },
};

type Props = { searchParams: Promise<{ next?: string }> };

export default async function PremiumPage({ searchParams }: Props) {
  const { next } = await searchParams;
  const backHref = next?.startsWith("/listings/") ? next : null;
  const [user, settings, payments, { locale }] = await Promise.all([
    requireUser(`/premium${backHref ? `?next=${encodeURIComponent(backHref)}` : ""}`),
    getSiteSettings(),
    serverApi<PaymentDTO[]>("/payments/mine").then((r) => r.data.filter((p) => p.purpose === "CONTACT_PASS")).catch(() => []),
    getI18n(),
  ]);
  const t = L[locale];
  const passUntil = user.contactPassUntil && new Date(user.contactPassUntil) > new Date() ? user.contactPassUntil : null;
  const waiting = payments.some((p) => p.status === "PENDING");
  const Icon = [Phone, MapPin, BadgeCheck];

  let body: React.ReactNode;
  if (!settings.feesEnabled) body = <Alert kind="success">{t.free}</Alert>;
  else if (isStaff(user.role)) body = <Alert kind="info">{t.staff}</Alert>;
  else if (waiting) body = <Alert kind="info">{t.waiting}</Alert>;
  else
    body = (
      <>
        {passUntil && (
          <Alert kind="success">
            {t.active(formatDate(passUntil, locale))} {t.extend}
          </Alert>
        )}
        <PaymentForm purpose="CONTACT_PASS" amount={settings.passFeeBdt} settings={settings} defaultPhone={user.phone} />
      </>
    );

  return (
    <div className="mx-auto max-w-xl space-y-6 px-4 py-10">
      <div className="space-y-3 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-brand-100 text-brand-700">
          <KeyRound className="size-6" aria-hidden />
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t.title}</h1>
        <p className="text-muted">{t.lead(formatBdt(settings.passFeeBdt, locale), formatNumber(settings.passDays, locale))}</p>
        <ul className="mx-auto inline-flex flex-col gap-1.5 text-left text-sm">
          {t.perks.map((p, i) => {
            const I = Icon[i]!;
            return (
              <li key={p} className="flex items-center gap-2">
                <I className="size-4 text-brand-600" aria-hidden /> {p}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="rounded-2xl border border-border bg-background p-5 shadow-card">{body}</div>

      <div className="text-center text-sm">
        <Link href={backHref ?? "/listings"} className="font-semibold text-brand-700 hover:underline">
          {backHref ? t.back : t.browse}
        </Link>
      </div>

      <PaymentHistory payments={payments} locale={locale} title={t.history} />
    </div>
  );
}
