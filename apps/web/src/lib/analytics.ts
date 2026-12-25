/** Google Analytics 4. Everything here is a no-op until NEXT_PUBLIC_GA_ID is set AND the visitor accepts cookies. */

const rawId = process.env.NEXT_PUBLIC_GA_ID ?? "";
/** Only a well-formed measurement ID (G-XXXXXXX) is used — it is inlined into a script tag. */
export const GA_ID = /^G-[A-Z0-9]{4,20}$/.test(rawId) ? rawId : "";
export const CONSENT_COOKIE = "bn_consent";

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    gtag?: Gtag;
    dataLayer?: unknown[];
  }
}

/** Events we care about for launch (see GA4 → Reports → Engagement → Events). */
export type AnalyticsEvent =
  | "contact_call" // tapped "Call" on an ad
  | "contact_whatsapp" // tapped "WhatsApp" on an ad
  | "inquiry_sent" // sent a message through the form
  | "listing_submitted" // landlord posted a new ad
  | "sign_up" // new account created
  | "login";

export function trackEvent(name: AnalyticsEvent, params?: Record<string, string | number | boolean | undefined>) {
  if (typeof window === "undefined" || !window.gtag) return;
  window.gtag("event", name, params ?? {});
}
