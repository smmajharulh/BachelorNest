"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { api } from "@/lib/api";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

export function FavoriteButton({
  listingId,
  initial,
  loggedIn,
  loginHref,
}: {
  listingId: string;
  initial: boolean;
  loggedIn: boolean;
  loginHref: string;
}) {
  const router = useRouter();
  const { t } = useI18n();
  const [fav, setFav] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (!loggedIn) return router.push(loginHref);
    setBusy(true);
    const next = !fav;
    setFav(next); // optimistic
    try {
      await api(`/favorites/${listingId}`, { method: next ? "POST" : "DELETE" });
    } catch {
      setFav(!next);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={fav}
      className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-3.5 py-2 text-sm font-semibold shadow-card transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-300"
    >
      <Heart className={cn("size-4", fav && "fill-red-500 text-red-500")} aria-hidden />
      {fav ? t.detail.saved : t.detail.save}
    </button>
  );
}
