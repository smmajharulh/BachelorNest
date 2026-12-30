"use client";

import { useEffect } from "react";

/** setTimeout can't hold more than ~24.8 days. */
const MAX_TIMEOUT = 2 ** 31 - 1;

/**
 * Logs the page out when the login reaches its time limit, even if nobody touches it. The API has already
 * ended the session by then; reloading lets proxy.ts clear the cookies and send protected pages to the login page.
 * (If the person logged in again in another tab, the reload simply picks up that new login.)
 */
export function SessionTimer({ remainingMs }: { remainingMs: number }) {
  useEffect(() => {
    // One second late, so the cookies are certainly gone.
    const endsAt = Date.now() + remainingMs + 1000;
    const check = () => {
      if (Date.now() >= endsAt) window.location.reload();
    };
    const timer = setTimeout(check, Math.min(remainingMs + 1000, MAX_TIMEOUT));
    // Timers stop while a phone or laptop sleeps: check again when the page is back on screen.
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [remainingMs]);

  return null;
}
