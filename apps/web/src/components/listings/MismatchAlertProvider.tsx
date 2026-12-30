"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { UserRound } from "lucide-react";
import { genderGate, type Gender, type GenderPref, type ListingCardDTO } from "@bachelornest/shared";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { genderGateText } from "./GenderGateBox";

const SHOW_MS = 5000;
/** Matches the toast-out animation in globals.css. */
const EXIT_MS = 250;

type Viewer = { id: string; gender: Gender | null };
type MismatchAlert = {
  /** True when the ad is only for the other gender. Owners can always open their own ads. */
  isMismatch: (listing: ListingCardDTO) => boolean;
  show: (adPref: GenderPref) => void;
};

const MismatchAlertContext = createContext<MismatchAlert>({ isMismatch: () => false, show: () => {} });

/** Shows a 5-second alert when someone taps an ad meant for the other gender. `viewer` is null for visitors and staff. */
export function MismatchAlertProvider({ viewer, children }: { viewer: Viewer | null; children: React.ReactNode }) {
  const { locale } = useI18n();
  const t = genderGateText[locale];
  // A new id on every tap, so tapping again replays the alert and restarts the 5 seconds.
  const [alert, setAlert] = useState<{ id: number; adPref: GenderPref } | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!alert) return;
    const leave = setTimeout(() => setLeaving(true), SHOW_MS);
    const remove = setTimeout(() => setAlert(null), SHOW_MS + EXIT_MS);
    return () => {
      clearTimeout(leave);
      clearTimeout(remove);
    };
  }, [alert]);

  const viewerId = viewer?.id;
  const gender = viewer?.gender;
  const isMismatch = useCallback(
    (l: ListingCardDTO) => !!viewerId && !!l.genderPref && l.ownerId !== viewerId && genderGate(l.genderPref, gender) === "MISMATCH",
    [viewerId, gender],
  );
  const show = useCallback((adPref: GenderPref) => {
    setLeaving(false);
    setAlert((prev) => ({ id: (prev?.id ?? 0) + 1, adPref }));
  }, []);
  const value = useMemo(() => ({ isMismatch, show }), [isMismatch, show]);

  return (
    <MismatchAlertContext.Provider value={value}>
      {children}
      {alert && (
        <div
          key={alert.id}
          role="alert"
          className={cn(
            "pointer-events-none fixed top-20 right-4 z-50 w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-2xl border border-border bg-background text-sm shadow-xl",
            leaving ? "toast-out" : "toast-in",
          )}
        >
          <div className="flex items-start gap-3 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
              <UserRound className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="font-bold">{t.mismatchTitle(alert.adPref === "MALE" ? t.male : t.female)}</p>
              <p className="mt-1 leading-relaxed text-muted">{t.mismatchText}</p>
            </div>
          </div>
          <span className="toast-timer block h-1 bg-brand" style={{ animationDuration: `${SHOW_MS}ms` }} aria-hidden />
        </div>
      )}
    </MismatchAlertContext.Provider>
  );
}

export const useMismatchAlert = () => useContext(MismatchAlertContext);
