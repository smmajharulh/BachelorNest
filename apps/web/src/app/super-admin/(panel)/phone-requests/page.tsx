import type { Metadata } from "next";
import { SupportInbox } from "@/components/support/SupportInbox";

export const metadata: Metadata = { title: "Super admin · Number changes", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ status?: string; page?: string }> };

export default async function PhoneRequestsPage({ searchParams }: Props) {
  return <SupportInbox endpoint="/super-admin/phone-requests" empty="🎉 No open number change requests." searchParams={await searchParams} />;
}
