import { clsx, type ClassValue } from "clsx";
import type { Locale } from "@/i18n/dictionaries";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

const numberLocale = (locale: Locale) => (locale === "bn" ? "bn-BD" : "en-IN");
const dateLocale = (locale: Locale) => (locale === "bn" ? "bn-BD" : "en-GB");

/** 12000 → "৳12,000" (or "৳১২,০০০" in Bangla) */
export function formatBdt(amount: number, locale: Locale = "en") {
  return `৳${amount.toLocaleString(numberLocale(locale))}`;
}

export function formatNumber(n: number, locale: Locale = "en") {
  return n.toLocaleString(numberLocale(locale));
}

/** "2027-01-01T00:00:00Z" → "1 Jan 2027" */
export function formatDate(iso: string, locale: Locale = "en") {
  return new Date(iso).toLocaleDateString(dateLocale(locale), { day: "numeric", month: "short", year: "numeric" });
}

/** Short date without year, e.g. "1 Jan" */
export function formatDayMonth(iso: string, locale: Locale = "en") {
  return new Date(iso).toLocaleDateString(dateLocale(locale), { day: "numeric", month: "short" });
}

export function isAvailableNow(iso: string) {
  return new Date(iso) <= new Date();
}

export function timeAgo(iso: string, locale: Locale = "en") {
  const s = Math.floor((new Date(iso).getTime() - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale === "bn" ? "bn" : "en", { numeric: "auto" });
  const units: [number, Intl.RelativeTimeFormatUnit][] = [
    [60 * 60 * 24 * 30, "month"],
    [60 * 60 * 24 * 7, "week"],
    [60 * 60 * 24, "day"],
    [60 * 60, "hour"],
    [60, "minute"],
  ];
  for (const [secs, unit] of units) {
    if (Math.abs(s) >= secs) return rtf.format(Math.round(s / secs), unit);
  }
  return rtf.format(0, "minute");
}

/** WhatsApp click-to-chat link for a BD number. */
export function whatsappLink(phone: string, text: string) {
  return `https://wa.me/88${phone}?text=${encodeURIComponent(text)}`;
}
