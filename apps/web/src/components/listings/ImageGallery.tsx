"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, ImageOff, X } from "lucide-react";
import type { ListingImageDTO } from "@bachelornest/shared";
import { useI18n } from "@/i18n/client";
import { cn, formatNumber } from "@/lib/utils";
import { FullImage } from "./FullImage";
import { imageUrl } from "@/lib/image-url";

const labels = {
  en: { noPhotos: "No photos yet", open: "View full photo", close: "Close", prev: "Previous photo", next: "Next photo", show: "Show photo" },
  bn: { noPhotos: "এখনো কোনো ছবি নেই", open: "পুরো ছবি দেখুন", close: "বন্ধ করুন", prev: "আগের ছবি", next: "পরের ছবি", show: "ছবি দেখুন" },
};

export function ImageGallery({ images, title }: { images: ListingImageDTO[]; title: string }) {
  const { locale } = useI18n();
  const L = labels[locale];
  const [active, setActive] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const count = images.length;
  const current = images[active];

  const go = useCallback((step: number) => setActive((i) => (i + step + count) % count), [count]);

  if (!current) {
    return (
      <div className="grid aspect-[16/10] place-items-center rounded-2xl border border-dashed border-border bg-gradient-to-br from-surface to-brand-50/50 text-muted dark:to-brand-950/30">
        <div className="text-center">
          <ImageOff className="mx-auto size-10 opacity-60" aria-hidden />
          <p className="mt-2 text-sm">{L.noPhotos}</p>
        </div>
      </div>
    );
  }

  const counter = `${formatNumber(active + 1, locale)} / ${formatNumber(count, locale)}`;
  const arrow =
    "absolute top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-slate-900 shadow-lg backdrop-blur transition-all hover:scale-105 hover:bg-white";

  return (
    <div className="space-y-2">
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-surface shadow-card">
        <button type="button" onClick={() => setViewerOpen(true)} aria-label={L.open} className="group absolute inset-0 cursor-zoom-in">
          <FullImage src={current.url} alt={`${title} — ${active + 1}`} loading="eager" />
          <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
            <Expand className="size-3.5" aria-hidden /> {count > 1 ? counter : L.open}
          </span>
        </button>
        {count > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label={L.prev} className={cn(arrow, "left-3")}>
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <button type="button" onClick={() => go(1)} aria-label={L.next} className={cn(arrow, "right-3")}>
              <ChevronRight className="size-5" aria-hidden />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="flex gap-2 overflow-x-auto p-0.5 pb-1">
          {images.map((img, i) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`${L.show} ${i + 1}`}
              className={cn(
                "relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-surface transition-all sm:w-24",
                i === active ? "border-brand shadow-brand" : "border-transparent opacity-60 hover:opacity-100",
              )}
            >
              <FullImage src={img.url} alt="" />
            </button>
          ))}
        </div>
      )}

      {viewerOpen && (
        <PhotoViewer
          images={images}
          index={active}
          title={title}
          counter={counter}
          labels={L}
          onStep={go}
          onClose={() => setViewerOpen(false)}
        />
      )}
    </div>
  );
}

/** Full-screen viewer: whole photo on a dark background. Esc closes, ←/→ and swipe change photo. */
function PhotoViewer({
  images,
  index,
  title,
  counter,
  labels: L,
  onStep,
  onClose,
}: {
  images: ListingImageDTO[];
  index: number;
  title: string;
  counter: string;
  labels: (typeof labels)["en"];
  onStep: (step: number) => void;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);
  const many = images.length > 1;
  const img = images[index]!;

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (many && e.key === "ArrowLeft") onStep(-1);
      else if (many && e.key === "ArrowRight") onStep(1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      opener?.focus();
    };
  }, [many, onClose, onStep]);

  const btn = "grid size-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[60] flex flex-col bg-black"
      onClick={onClose}
      onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        const start = touchX.current;
        const end = e.changedTouches[0]?.clientX;
        touchX.current = null;
        if (!many || start == null || end == null || Math.abs(end - start) < 50) return;
        onStep(end < start ? 1 : -1);
      }}
    >
      <div className="flex items-center justify-between p-3 text-sm text-white/80" onClick={(e) => e.stopPropagation()}>
        <span>{many ? counter : ""}</span>
        <button ref={closeRef} type="button" onClick={onClose} aria-label={L.close} className={btn}>
          <X className="size-5" aria-hidden />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-4 sm:px-16">
        {/* eslint-disable-next-line @next/next/no-img-element -- images come from our API, already resized */}
        <img
          src={imageUrl(img.url)}
          alt={`${title} — ${index + 1}`}
          className="max-h-full max-w-full object-contain select-none"
          onClick={(e) => e.stopPropagation()}
          draggable={false}
        />
        {many && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onStep(-1);
              }}
              aria-label={L.prev}
              className={cn(btn, "absolute top-1/2 left-2 hidden -translate-y-1/2 sm:grid")}
            >
              <ChevronLeft className="size-6" aria-hidden />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onStep(1);
              }}
              aria-label={L.next}
              className={cn(btn, "absolute top-1/2 right-2 hidden -translate-y-1/2 sm:grid")}
            >
              <ChevronRight className="size-6" aria-hidden />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
