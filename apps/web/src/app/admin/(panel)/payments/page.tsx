import type { Metadata } from "next";
import Link from "next/link";
import { PAYMENT_STATUSES, type PaymentDTO, type PaymentStatus } from "@bachelornest/shared";
import { serverApi } from "@/lib/server-api";
import { cn, formatBdt, timeAgo } from "@/lib/utils";
import { PaymentReviewButtons } from "@/components/admin/PaymentReviewButtons";
import { PaymentStatusBadge } from "@/components/payments/PaymentHistory";
import { Pagination } from "@/components/common/Pagination";

export const metadata: Metadata = { title: "Admin · Payments" };

type Props = { searchParams: Promise<{ status?: string; page?: string }> };

const TABS: { status: PaymentStatus; label: string }[] = [
  { status: "PENDING", label: "To check" },
  { status: "SUCCESS", label: "Approved" },
  { status: "FAILED", label: "Rejected" },
];

export default async function AdminPaymentsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const status = (PAYMENT_STATUSES as readonly string[]).includes(sp.status ?? "") ? (sp.status as PaymentStatus) : "PENDING";
  const page = Math.max(1, Number(sp.page) || 1);
  const payments = await serverApi<PaymentDTO[]>(`/admin/payments?status=${status}&page=${page}&limit=20`);

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Check each Transaction ID in your bKash/Nagad merchant or personal app before approving. Approving an ad payment
        sends a new ad to review (or puts a reposted ad back live); approving a contact pass unlocks contacts for the user.
      </p>
      <div className="flex flex-wrap gap-1.5">
        {TABS.map((tab) => (
          <Link
            key={tab.status}
            href={`/admin/payments?status=${tab.status}`}
            className={cn(
              "rounded-full border px-3 py-1 text-sm",
              tab.status === status ? "border-brand bg-brand text-white" : "border-border hover:bg-surface",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {payments.data.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-surface/60 px-4 py-16 text-center text-muted">
          {status === "PENDING" ? "🎉 No payments waiting." : "Nothing here."}
        </p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-background shadow-card">
          {payments.data.map((p) => {
            const what = p.purpose === "AD_POST" ? "Ad post" : "Contact pass";
            const method = p.method === "BKASH" ? "bKash" : "Nagad";
            return (
              <li key={p.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1 space-y-0.5 text-sm">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-bold">{formatBdt(p.amountBdt)}</span>
                    <span className="rounded-md bg-surface px-1.5 py-0.5 text-xs font-semibold">{what}</span>
                    <span>
                      {method} TrxID <span className="font-mono font-semibold">{p.transactionId}</span>
                    </span>
                  </p>
                  <p className="text-muted">
                    From {p.senderPhone} · {p.user ? `by ${p.user.name} (${p.user.phone}, ${p.user.role.toLowerCase()})` : "deleted account"} · {timeAgo(p.createdAt)}
                  </p>
                  {p.listing && (
                    <p className="text-muted">
                      Ad:{" "}
                      <Link href={`/listings/${p.listing.slug}`} target="_blank" className="font-medium text-foreground hover:text-brand-700">
                        {p.listing.title}
                      </Link>
                    </p>
                  )}
                  {p.adminNote && <p className="text-red-600">{p.adminNote}</p>}
                </div>
                {p.status === "PENDING" ? (
                  <PaymentReviewButtons paymentId={p.id} summary={`${formatBdt(p.amountBdt)} ${method} ${p.transactionId}`} />
                ) : (
                  <PaymentStatusBadge status={p.status} />
                )}
              </li>
            );
          })}
        </ul>
      )}
      {payments.meta && <Pagination meta={payments.meta} basePath="/admin/payments" params={{ status }} />}
    </div>
  );
}
