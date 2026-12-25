import type { PaymentDTO, PaymentStatus } from "@bachelornest/shared";
import type { Locale } from "@/i18n/dictionaries";
import { cn, formatBdt, formatDate } from "@/lib/utils";

const STATUS: Record<PaymentStatus, { en: string; bn: string; cls: string }> = {
  PENDING: { en: "Checking", bn: "যাচাই হচ্ছে", cls: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200" },
  SUCCESS: { en: "Approved", bn: "অনুমোদিত", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200" },
  FAILED: { en: "Rejected", bn: "বাতিল", cls: "bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-200" },
  REFUNDED: { en: "Refunded", bn: "ফেরত", cls: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
};

export function PaymentStatusBadge({ status, locale = "en" }: { status: PaymentStatus; locale?: Locale }) {
  return <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", STATUS[status].cls)}>{STATUS[status][locale]}</span>;
}

export function PaymentHistory({ payments, locale, title }: { payments: PaymentDTO[]; locale: Locale; title: string }) {
  if (!payments.length) return null;
  return (
    <section className="space-y-2">
      <h2 className="font-semibold">{title}</h2>
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-background shadow-card text-sm">
        {payments.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
            <span className="font-semibold">{formatBdt(p.amountBdt, locale)}</span>
            <span className="text-muted">
              {p.method === "BKASH" ? "bKash" : "Nagad"} · <span className="font-mono">{p.transactionId}</span> · {formatDate(p.createdAt, locale)}
            </span>
            <span className="ml-auto">
              <PaymentStatusBadge status={p.status} locale={locale} />
            </span>
            {p.adminNote && <p className="w-full text-xs text-red-600">{p.adminNote}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
