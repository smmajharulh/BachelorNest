import Link from "next/link";
import { Home, Mail } from "lucide-react";
import { canPostAds } from "@bachelornest/shared";
import { getCurrentUser } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { SOCIAL } from "@/lib/social";

// lucide-react has no brand logos, so these two are inline.
const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
    <path d="M14 8.5V6.8c0-.8.5-1 1-1h2.2V2.2L14.2 2C10.9 2 10 4.3 10 6.3v2.2H7v4h3V22h4v-9.5h2.900l.5-4H14z" />
  </svg>
);
const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="2" y="2" width="20" height="20" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <path d="M17.5 6.5h.01" />
  </svg>
);

export async function Footer() {
  const [{ t }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  const showPostAd = !user || canPostAds(user.role);
  const link = "transition-colors hover:text-brand-700 dark:hover:text-brand-200";
  const heading = "text-xs font-bold tracking-wider text-foreground uppercase";
  const social =
    "grid size-11 place-items-center rounded-xl border border-border bg-background text-brand-700 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand hover:bg-brand hover:text-white dark:text-brand-200 dark:hover:text-white";

  return (
    <footer className="relative mt-8 border-t border-border bg-surface">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-400/60 to-transparent"
      />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 text-sm sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <p className="flex items-center gap-2 font-sans text-base font-extrabold tracking-tight text-brand-800 dark:text-brand-100">
            <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-brand">
              <Home className="size-4" aria-hidden />
            </span>
            BachelorNest
          </p>
          <p className="mt-3 max-w-xs leading-relaxed text-muted">{t.footer.tagline}</p>
        </div>
        <div>
          <p className={heading}>{t.footer.explore}</p>
          <ul className="mt-3 space-y-2 text-muted">
            <li><Link href="/listings" className={link}>{t.footer.allListings}</Link></li>
            {showPostAd && <li><Link href="/dashboard/listings/new" className={link}>{t.footer.postAd}</Link></li>}
            <li><Link href="/safety-tips" className={link}>{t.footer.safetyTips}</Link></li>
          </ul>
        </div>
        <div>
          <p className={heading}>{t.footer.company}</p>
          <ul className="mt-3 space-y-2 text-muted">
            <li><Link href="/about" className={link}>{t.footer.about}</Link></li>
            <li><Link href="/contact" className={link}>{t.footer.contact}</Link></li>
            <li><Link href="/terms" className={link}>{t.footer.terms}</Link></li>
            <li><Link href="/privacy" className={link}>{t.footer.privacy}</Link></li>
          </ul>
        </div>
        <div>
          <p className={heading}>{t.footer.follow}</p>
          <ul className="mt-3 flex gap-2.5">
            <li><a href={SOCIAL.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Facebook" className={social}><FacebookIcon /></a></li>
            <li><a href={SOCIAL.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram" className={social}><InstagramIcon /></a></li>
            <li><a href={`mailto:${SOCIAL.email}`} aria-label={t.footer.email} title={t.footer.email} className={social}><Mail className="size-5" aria-hidden /></a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <p className="mx-auto max-w-6xl px-4 py-5 text-center text-xs text-muted">
          © {new Date().getFullYear()} BachelorNest · {t.footer.madeIn}
        </p>
      </div>
    </footer>
  );
}
