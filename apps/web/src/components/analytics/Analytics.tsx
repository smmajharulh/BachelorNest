"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { CONSENT_COOKIE, GA_ID, trackEvent, type AnalyticsEvent } from "@/lib/analytics";
import { useI18n } from "@/i18n/client";

type Consent = "granted" | "denied" | null;

function readConsent(): Consent {
  const m = document.cookie.match(new RegExp(`(?:^|; )${CONSENT_COOKIE}=(granted|denied)`));
  return (m?.[1] as Consent) ?? null;
}

function saveConsent(value: "granted" | "denied") {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${value}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax${secure}`;
}

/**
 * Loads GA4 only after the visitor accepts, and shows a small bilingual cookie notice.
 * Page views on client-side navigation are tracked automatically by GA4's
 * "enhanced measurement" (browser history events), so no router hook is needed.
 *
 * Server Components can track clicks without JavaScript of their own:
 *   <a href="tel:..." data-track="contact_call" data-track-id={listing.id}>
 */
export function Analytics() {
  const { t } = useI18n();
  const [consent, setConsent] = useState<Consent | "unknown">("unknown");

  useEffect(() => setConsent(readConsent()), []);

  // One delegated listener for every [data-track] element on the site.
  useEffect(() => {
    if (consent !== "granted") return;
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-track]");
      if (el) trackEvent(el.dataset.track as AnalyticsEvent, { listing_id: el.dataset.trackId });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [consent]);

  if (!GA_ID) return null;

  return (
    <>
      {consent === "granted" && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_ID}',{anonymize_ip:true});`}
          </Script>
        </>
      )}

      {consent === null && (
        <div
          role="dialog"
          aria-live="polite"
          aria-label="Cookie notice"
          className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-2xl rounded-xl border border-border bg-background p-4 shadow-lg sm:flex sm:items-center sm:gap-4"
        >
          <p className="text-sm text-muted">
            {t.consent.text}{" "}
            <Link href="/privacy" className="font-medium text-brand-700 underline">
              {t.consent.more}
            </Link>
          </p>
          <div className="mt-3 flex shrink-0 gap-2 sm:mt-0">
            <button
              type="button"
              onClick={() => {
                saveConsent("denied");
                setConsent("denied");
              }}
              className="rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-surface"
            >
              {t.consent.decline}
            </button>
            <button
              type="button"
              onClick={() => {
                saveConsent("granted");
                setConsent("granted");
              }}
              className="rounded-xl bg-brand shadow-brand transition-all hover:bg-brand-700 px-4 py-2 text-sm font-semibold text-white"
            >
              {t.consent.accept}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
