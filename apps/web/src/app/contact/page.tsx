import type { Metadata } from "next";
import Link from "next/link";
import type { MySupportRequestDTO } from "@bachelornest/shared";
import { getCurrentUser } from "@/lib/auth";
import { serverApi } from "@/lib/server-api";
import { getI18n } from "@/i18n/server";
import { cn, timeAgo } from "@/lib/utils";
import { ContactForm } from "@/components/support/ContactForm";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Report a problem to the BachelorNest team or ask to change your account's mobile number.",
  alternates: { canonical: "/contact" },
};

const L = {
  en: {
    title: "Contact us",
    intro: "Tell us about a problem, or ask us to change the mobile number on your account.",
    loginText: "Log in first, so we know which account to help.",
    login: "Log in",
    yours: "Your recent requests",
    PROBLEM: "Problem report",
    PHONE_CHANGE: "Number change",
    status: { OPEN: "Waiting", RESOLVED: "Done", DISMISSED: "Closed" },
  },
  bn: {
    title: "যোগাযোগ করুন",
    intro: "কোনো সমস্যা জানান, অথবা আপনার অ্যাকাউন্টের মোবাইল নম্বর পরিবর্তনের অনুরোধ করুন।",
    loginText: "আগে লগইন করুন, যাতে আমরা বুঝতে পারি কোন অ্যাকাউন্টের জন্য সাহায্য দরকার।",
    login: "লগইন",
    yours: "আপনার সাম্প্রতিক অনুরোধ",
    PROBLEM: "সমস্যার রিপোর্ট",
    PHONE_CHANGE: "নম্বর পরিবর্তন",
    status: { OPEN: "অপেক্ষমাণ", RESOLVED: "সম্পন্ন", DISMISSED: "বন্ধ" },
  },
};

type Props = { searchParams: Promise<{ type?: string }> };

export default async function ContactPage({ searchParams }: Props) {
  const [{ type }, { locale }, user] = await Promise.all([searchParams, getI18n(), getCurrentUser()]);
  const t = L[locale];
  const wantsPhone = type === "phone";
  const mine = user ? await serverApi<MySupportRequestDTO[]>("/support/mine").then((r) => r.data).catch(() => []) : [];

  return (
    <div className="mx-auto max-w-xl space-y-6 px-4 py-10 sm:py-14">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">{t.title}</h1>
        <p className="mt-2 text-muted">{t.intro}</p>
      </div>

      {user ? (
        <ContactForm key={String(wantsPhone)} phone={user.phone} initialType={wantsPhone ? "PHONE_CHANGE" : "PROBLEM"} />
      ) : (
        <div className="space-y-4 rounded-2xl border border-border bg-surface/60 px-6 py-10 text-center">
          <p className="text-muted">{t.loginText}</p>
          <Link
            href={`/login?next=${encodeURIComponent(wantsPhone ? "/contact?type=phone" : "/contact")}`}
            className="inline-flex rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-white shadow-brand transition-all hover:bg-brand-700"
          >
            {t.login}
          </Link>
        </div>
      )}

      {mine.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">{t.yours}</h2>
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-background shadow-card">
            {mine.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-3 p-4 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold">
                    {t[r.type]}
                    {r.newPhone && ` → ${r.newPhone}`}
                  </p>
                  {r.message && <p className="mt-0.5 line-clamp-2 break-words text-muted">{r.message}</p>}
                  <p className="mt-1 text-xs text-muted">{timeAgo(r.createdAt, locale)}</p>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold",
                    r.status === "OPEN" && "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
                    r.status === "RESOLVED" && "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
                    r.status === "DISMISSED" && "bg-surface text-muted",
                  )}
                >
                  {t.status[r.status]}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
