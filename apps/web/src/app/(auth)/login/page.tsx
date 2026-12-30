import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Home } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { PageNotice } from "@/components/common/AlertPopup";
import { LoginForm } from "@/components/auth/LoginForm";
import { GoogleLoginForm } from "@/components/auth/GoogleLoginForm";
import { Alert } from "@/components/ui/form";

/** Google (Firebase) when its web config is set; otherwise the phone-code login (development fallback). */
const googleLogin = Boolean(
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
);

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

type Props = { searchParams: Promise<{ next?: string; ended?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const { next, ended } = await searchParams;
  // Only allow internal redirects.
  const nextPath = next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";

  if (await getCurrentUser()) redirect(nextPath);
  const { t } = await getI18n();

  return (
    <div className="relative isolate overflow-hidden">
      <div aria-hidden className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_60%_55%_at_50%_0%,black,transparent)]" />
      <div aria-hidden className="absolute -top-40 left-1/2 -z-10 size-[32rem] -translate-x-1/2 rounded-full bg-brand-200/40 blur-3xl dark:bg-brand-700/20" />
    <div className="mx-auto max-w-md px-4 py-12 sm:py-20">
      <span className="mb-5 grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-brand">
        <Home className="size-6" aria-hidden />
      </span>
      <h1 className="text-3xl font-extrabold tracking-tight">{t.login.title}</h1>
      <p className="mt-2 leading-relaxed text-muted">{googleLogin ? t.login.googleSubtitle : t.login.subtitle}</p>
      <div className="mt-8 space-y-4">
        {ended && <PageNotice param="ended" kind="info">{t.login.ended}</PageNotice>}
        {googleLogin ? (
          <GoogleLoginForm nextPath={nextPath} />
        ) : (
          <>
            {process.env.NODE_ENV !== "production" && <Alert kind="info">{t.login.devOtp}</Alert>}
            <LoginForm nextPath={nextPath} />
          </>
        )}
      </div>
    </div>
    </div>
  );
}
