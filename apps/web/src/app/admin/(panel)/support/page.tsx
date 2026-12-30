import type { Metadata } from "next";
import { SupportInbox } from "@/components/support/SupportInbox";

export const metadata: Metadata = { title: "Admin · Problems" };

type Props = { searchParams: Promise<{ status?: string; page?: string }> };

/** Problems sent from the Contact us page. Phone number requests are on /super-admin/phone-requests. */
export default async function AdminSupportPage({ searchParams }: Props) {
  return <SupportInbox endpoint="/admin/support" empty="🎉 No open problems." searchParams={await searchParams} />;
}
