"use client";

import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { LOCALE_COOKIE } from "@/i18n/dictionaries";
import { cn } from "@/lib/utils";

/** `compact` hides the text on phones, where the signed-in navbar has more buttons. */
export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const { locale, t } = useI18n();

  return (
    <button
      type="button"
      onClick={() => {
        const next = locale === "en" ? "bn" : "en";
        document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        router.refresh();
      }}
      className="inline-flex items-center gap-1.5 rounded-xl border border-transparent px-2 py-2 text-sm font-medium text-muted transition-colors hover:border-border hover:bg-surface hover:text-foreground sm:px-2.5"
      aria-label={locale === "en" ? "বাংলায় দেখুন" : "Switch to English"}
    >
      <Languages className="size-4" aria-hidden />
      <span className={cn(locale === "en" && "font-bangla", compact && "hidden sm:inline")}>{t.nav.language}</span>
    </button>
  );
}
