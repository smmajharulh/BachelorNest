"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageCircle, Phone } from "lucide-react";
import type { InquiryDTO } from "@bachelornest/shared";
import { api } from "@/lib/api";
import { cn, timeAgo, whatsappLink } from "@/lib/utils";
import { VerifiedTick } from "@/components/common/VerifiedTick";
import { imageUrl } from "@/lib/image-url";

const statusStyle: Record<InquiryDTO["status"], string> = {
  NEW: "bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-200",
  READ: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  REPLIED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200",
  CLOSED: "bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
};
const statusLabel: Record<InquiryDTO["status"], string> = { NEW: "New", READ: "Read", REPLIED: "Replied", CLOSED: "Closed" };

export function InquiryItem({ inquiry, mode }: { inquiry: InquiryDTO; mode: "received" | "sent" }) {
  const router = useRouter();
  const [status, setStatus] = useState(inquiry.status);
  const i = inquiry;

  async function update(next: "READ" | "REPLIED" | "CLOSED") {
    setStatus(next);
    await api(`/inquiries/${i.id}`, { method: "PATCH", json: { status: next } }).catch(() => setStatus(i.status));
    router.refresh();
  }

  // Opening the inbox counts as reading new messages (badge stays visible this time).
  useEffect(() => {
    if (mode === "received" && i.status === "NEW") {
      void api(`/inquiries/${i.id}`, { method: "PATCH", json: { status: "READ" } }).catch(() => {});
    }
  }, [mode, i.id, i.status]);

  const btn = "rounded-md border border-border px-2.5 py-1 text-xs font-semibold hover:bg-surface";

  return (
    <li className={cn("rounded-xl border p-4", i.status === "NEW" && mode === "received" ? "border-brand" : "border-border")}>
      <div className="flex gap-3">
        <Link href={`/listings/${i.listing.slug}`} className="size-14 shrink-0 overflow-hidden rounded-lg bg-surface">
          {i.listing.coverUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl(i.listing.coverUrl, 240)} alt="" className="size-full object-cover" />
          )}
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">
              {mode === "received" ? i.sender?.name : `To ${i.owner?.name}`}
              {(mode === "received" ? i.sender : i.owner)?.isVerified && <VerifiedTick />}
            </p>
            <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", statusStyle[status])}>{statusLabel[status]}</span>
            <span className="text-xs text-muted">{timeAgo(i.createdAt)}</span>
          </div>
          <Link href={`/listings/${i.listing.slug}`} className="block truncate text-sm text-muted hover:text-brand-700">
            Re: {i.listing.title}
          </Link>
          <p className="mt-2 whitespace-pre-line text-sm">{i.message}</p>

          {mode === "received" && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {i.sender?.phone ? (
                <>
                  <a href={`tel:${i.sender.phone}`} className={cn(btn, "inline-flex items-center gap-1")} onClick={() => update("REPLIED")}>
                    <Phone className="size-3.5" aria-hidden /> {i.sender.phone}
                  </a>
                  <a
                    href={whatsappLink(i.sender.phone, `Hi ${i.sender.name}, about your message on BachelorNest for "${i.listing.title}":`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(btn, "inline-flex items-center gap-1")}
                    onClick={() => update("REPLIED")}
                  >
                    <MessageCircle className="size-3.5" aria-hidden /> WhatsApp
                  </a>
                </>
              ) : (
                <span className="text-xs text-muted">The sender didn&apos;t share a phone number.</span>
              )}
              {status !== "REPLIED" && status !== "CLOSED" && (
                <button className={btn} onClick={() => update("REPLIED")}>Mark replied</button>
              )}
              {status !== "CLOSED" && (
                <button className={btn} onClick={() => update("CLOSED")}>Close</button>
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
