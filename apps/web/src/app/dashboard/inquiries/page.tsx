import type { Metadata } from "next";
import Link from "next/link";
import type { InquiryDTO } from "@bachelornest/shared";
import { serverApi } from "@/lib/server-api";
import { cn } from "@/lib/utils";
import { InquiryItem } from "@/components/dashboard/InquiryItem";

export const metadata: Metadata = { title: "Messages" };

type Props = { searchParams: Promise<{ tab?: string }> };

export default async function InquiriesPage({ searchParams }: Props) {
  const tab = (await searchParams).tab === "sent" ? "sent" : "received";
  const [received, sent] = await Promise.all([
    serverApi<InquiryDTO[]>("/inquiries/received").then((r) => r.data),
    serverApi<InquiryDTO[]>("/inquiries/sent").then((r) => r.data),
  ]);
  const items = tab === "received" ? received : sent;
  const unread = received.filter((i) => i.status === "NEW").length;

  const tabClass = (active: boolean) =>
    cn("rounded-lg px-3 py-1.5 text-sm font-medium", active ? "bg-brand text-white" : "hover:bg-surface");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Messages</h1>

      <div className="flex gap-1">
        <Link href="/dashboard/inquiries" className={tabClass(tab === "received")}>
          Received ({received.length}){unread > 0 && ` · ${unread} new`}
        </Link>
        <Link href="/dashboard/inquiries?tab=sent" className={tabClass(tab === "sent")}>
          Sent ({sent.length})
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-4 py-16 text-center">
          <p className="font-semibold">{tab === "received" ? "No messages yet" : "You haven't messaged anyone yet"}</p>
          <p className="mt-1 text-sm text-muted">
            {tab === "received"
              ? "When someone sends a message about your ad, it shows up here."
              : "Use “Send a message” on any listing to contact the owner."}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((i) => (
            <InquiryItem key={i.id} inquiry={i} mode={tab} />
          ))}
        </ul>
      )}
    </div>
  );
}
