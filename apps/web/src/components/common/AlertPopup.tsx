"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CircleCheck, Info, TriangleAlert } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/form";

type Kind = "error" | "info" | "success";

const STYLE = {
  error: { icon: TriangleAlert, className: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" },
  info: { icon: Info, className: "bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-200" },
  success: { icon: CircleCheck, className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" },
};

/**
 * A message the person has to close, for the result of something they did:
 * `{error && <AlertPopup onClose={() => setError(undefined)}>{error}</AlertPopup>}`.
 * Notes that describe the page itself (e.g. why an ad was rejected) stay on the page: use `Alert`.
 */
export function AlertPopup({ kind = "error", onClose, children }: { kind?: Kind; onClose: () => void; children: React.ReactNode }) {
  const { t } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const { icon: Icon, className } = STYLE[kind];

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);

  function dismiss() {
    dialog.current?.close();
    // Take them to the first field that needs fixing.
    if (kind === "error") document.querySelector<HTMLElement>("[data-field-error] :is(input, select, textarea)")?.focus();
    onClose();
  }

  // Outside the page's own markup, so a surrounding form or table can't affect it.
  return createPortal(
    <dialog
      ref={dialog}
      role="alertdialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      // React's development double-run closes and reopens it; only a real close counts.
      onClose={() => !dialog.current?.open && dismiss()}
      onClick={(e) => e.target === e.currentTarget && dismiss()}
      className="pop-in m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-border bg-background text-foreground shadow-xl backdrop:bg-black/50"
    >
      <div className="p-6 text-center">
        <span className={cn("mx-auto grid size-12 place-items-center rounded-full", className)}>
          <Icon className="size-6" aria-hidden />
        </span>
        <h2 id={`${id}-title`} className="mt-4 text-lg leading-snug font-bold">{t.popup[kind]}</h2>
        <div id={`${id}-text`} className="mt-1.5 text-sm leading-relaxed break-words text-muted">{children}</div>
        <Button type="button" autoFocus className="mt-6 w-full" onClick={dismiss}>
          {t.popup.ok}
        </Button>
      </div>
    </dialog>,
    document.body,
  );
}

/** A one-time pop-up asked for by the address, e.g. `?created=1`. Closing it removes `param`, so a reload doesn't show it again. */
export function PageNotice({ param, kind = "success", children }: { param: string; kind?: Kind; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  // Pop-ups need the browser, so it opens after the page has loaded.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setOpen(true), []);

  if (!open) return null;
  return (
    <AlertPopup
      kind={kind}
      onClose={() => {
        const url = new URL(window.location.href);
        url.searchParams.delete(param);
        window.history.replaceState(null, "", url);
        setOpen(false);
      }}
    >
      {children}
    </AlertPopup>
  );
}
