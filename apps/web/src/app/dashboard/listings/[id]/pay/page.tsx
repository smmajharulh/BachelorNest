import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LIMITS, type ListingDetailDTO, type PaymentDTO } from "@bachelornest/shared";
import { requireUser } from "@/lib/auth";
import { ApiClientError } from "@/lib/api";
import { serverApi } from "@/lib/server-api";
import { getSiteSettings } from "@/lib/settings";
import { getI18n } from "@/i18n/server";
import { formatBdt, formatNumber } from "@/lib/utils";
import { Alert } from "@/components/ui/form";
import { PaymentForm } from "@/components/payments/PaymentForm";
import { PaymentHistory } from "@/components/payments/PaymentHistory";

export const metadata: Metadata = { title: "Pay for your ad" };

const L = {
  en: {
    title: "Pay for your ad",
    lead: (fee: string, days: string) => `Each ad costs ${fee} and stays live for ${days} days.`,
    afterNew: "After we confirm the payment, your ad goes to a quick review and then goes live.",
    afterRepost: "After we confirm the payment, your ad goes live again right away.",
    waiting: "We got your payment and are checking it — usually within a few hours.",
    notNeeded: "This ad doesn't need a payment right now.",
    history: "Payments for this ad",
    back: "Back to my ads",
  },
  bn: {
    title: "বিজ্ঞাপনের পেমেন্ট",
    lead: (fee: string, days: string) => `প্রতিটি বিজ্ঞাপন ${fee}, চালু থাকবে ${days} দিন।`,
    afterNew: "পেমেন্ট নিশ্চিত হলে বিজ্ঞাপনটি দ্রুত যাচাই করে চালু করা হবে।",
    afterRepost: "পেমেন্ট নিশ্চিত হলেই বিজ্ঞাপনটি আবার চালু হবে।",
    waiting: "আপনার পেমেন্ট পেয়েছি, যাচাই চলছে — সাধারণত কয়েক ঘণ্টার মধ্যে।",
    notNeeded: "এই বিজ্ঞাপনের জন্য এখন কোনো পেমেন্ট লাগবে না।",
    history: "এই বিজ্ঞাপনের পেমেন্ট",
    back: "আমার বিজ্ঞাপনে ফিরে যান",
  },
};

type Props = { params: Promise<{ id: string }> };

export default async function PayForAdPage({ params }: Props) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/listings/${id}/pay`);
  const [listing, settings, payments, { locale }] = await Promise.all([
    serverApi<ListingDetailDTO>(`/listings/${encodeURIComponent(id)}/edit`)
      .then((r) => r.data)
      .catch((e) => {
        if (e instanceof ApiClientError && (e.status === 404 || e.status === 403)) notFound();
        throw e;
      }),
    getSiteSettings(),
    serverApi<PaymentDTO[]>("/payments/mine").then((r) => r.data.filter((p) => p.listing?.id === id)).catch(() => []),
    getI18n(),
  ]);
  const t = L[locale];
  const waiting = payments.some((p) => p.status === "PENDING");
  const needsPayment = listing.status === "AWAITING_PAYMENT" && settings.feesEnabled;

  return (
    <div className="max-w-xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t.title}</h1>
        <p className="font-medium">{listing.title}</p>
        <p className="text-sm text-muted">
          {t.lead(formatBdt(settings.adFeeBdt, locale), formatNumber(LIMITS.LISTING_EXPIRY_DAYS, locale))} {listing.publishedAt ? t.afterRepost : t.afterNew}
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-background p-5 shadow-card">
        {!needsPayment ? (
          <Alert kind="info">{t.notNeeded}</Alert>
        ) : waiting ? (
          <Alert kind="info">{t.waiting}</Alert>
        ) : (
          <PaymentForm purpose="AD_POST" listingId={id} amount={settings.adFeeBdt} settings={settings} defaultPhone={user.phone} />
        )}
      </div>

      <PaymentHistory payments={payments} locale={locale} title={t.history} />

      <Link href="/dashboard/listings" className="inline-block text-sm font-semibold text-brand-700 hover:underline">
        ← {t.back}
      </Link>
    </div>
  );
}
