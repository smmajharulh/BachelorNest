"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { useFavorites } from "./FavoritesProvider";

/** Round heart that saves / unsaves a listing. Sits on the top-right corner of its photo. */
export function FavoriteButton({
  listingId,
  title,
  className,
}: {
  listingId: string;
  title: string;
  className?: string;
}) {
  const router = useRouter();
  const { t } = useI18n();
  const { loggedIn, isSaved, toggle } = useFavorites();
  const [busy, setBusy] = useState(false);
  const saved = isSaved(listingId);

  async function onClick() {
    if (!loggedIn) {
      // Come back to this same page (and its filters) after logging in.
      return router.push(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    }
    setBusy(true);
    await toggle(listingId);
    setBusy(false);
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-pressed={saved}
      aria-label={`${t.detail.save}: ${title}`}
      title={saved ? t.detail.saved : t.detail.save}
      className={cn(
        "grid size-10 place-items-center rounded-full bg-background/95 text-foreground/80 shadow-md backdrop-blur transition-all hover:scale-110 hover:text-red-500 active:scale-95",
        className,
      )}
    >
      <Heart className={cn("size-5", saved && "fill-red-500 text-red-500")} aria-hidden />
    </button>
  );
}
