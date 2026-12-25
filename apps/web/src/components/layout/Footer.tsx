import Link from "next/link";
import { Home } from "lucide-react";
import { POPULAR_AREAS, canPostAds } from "@bachelornest/shared";
import { getCurrentUser } from "@/lib/auth";
import { getI18n } from "@/i18n/server";

export async function Footer() {
  const [{ t, locale }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  const showPostAd = !user || canPostAds(user.role);
  const link = "transition-colors hover:text-brand-700 dark:hover:text-brand-200";
  const heading = "text-xs font-bold tracking-wider text-foreground uppercase";

  return (
    <footer className="relative mt-8 border-t border-border bg-surface">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-400/60 to-transparent"
      />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 text-sm sm:grid-cols-2 lg:grid-cols-[1.2fr_0.8fr_1.7fr_0.8fr]">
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
          <p className={heading}>{t.footer.popularAreas}</p>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-muted [&_a]:whitespace-nowrap">
            {POPULAR_AREAS.map((a) => (
              <li key={a.slug}>
                <Link href={`/rent/${a.slug}`} className={link}>{locale === "bn" ? a.nameBn : a.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className={heading}>{t.footer.company}</p>
          <ul className="mt-3 space-y-2 text-muted">
            <li><Link href="/about" className={link}>{t.footer.about}</Link></li>
            <li><Link href="/terms" className={link}>{t.footer.terms}</Link></li>
            <li><Link href="/privacy" className={link}>{t.footer.privacy}</Link></li>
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
