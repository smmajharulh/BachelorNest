import type { Metadata, Viewport } from "next";
import { Hind_Siliguri, Inter } from "next/font/google";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { I18nProvider } from "@/i18n/client";
import { Analytics } from "@/components/analytics/Analytics";
import { getLocale } from "@/i18n/server";
import { ConfirmProvider } from "@/components/common/ConfirmProvider";
import { FavoritesProvider } from "@/components/listings/FavoritesProvider";
import { MismatchAlertProvider } from "@/components/listings/MismatchAlertProvider";
import { isStaff } from "@bachelornest/shared";
import { getCurrentUser, getSavedIds, getSessionRemainingMs } from "@/lib/auth";
import { SessionTimer } from "@/components/auth/SessionTimer";
import { DEFAULT_DESCRIPTION, SERVICE_AREA, SITE_NAME, SITE_URL, siteJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: "BachelorNest — Bachelor seats, rooms & flats in Bashundhara R/A, Dhaka",
    template: "%s | BachelorNest",
  },
  description: DEFAULT_DESCRIPTION,
  keywords: [
    "bachelor to-let Bashundhara",
    "seat rent Bashundhara",
    "room rent Bashundhara R/A",
    "mess seat near NSU",
    "bachelor flat near IUB",
    "student seat near AIUB",
    "বসুন্ধরা ব্যাচেলর বাসা ভাড়া",
    "বসুন্ধরা সিট ভাড়া",
  ],
  category: "real estate",
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_BD",
    alternateLocale: ["bn_BD"],
    title: "BachelorNest — Bachelor seats, rooms & flats in Bashundhara R/A, Dhaka",
    description: DEFAULT_DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  formatDetection: { telephone: false },
  // Local search: where this site's listings are.
  other: {
    "geo.region": SERVICE_AREA.regionCode,
    "geo.placename": `${SERVICE_AREA.name}, ${SERVICE_AREA.city}`,
    "geo.position": `${SERVICE_AREA.lat};${SERVICE_AREA.lng}`,
    ICBM: `${SERVICE_AREA.lat}, ${SERVICE_AREA.lng}`,
  },
};

export const viewport: Viewport = {
  themeColor: "#0567cc",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, savedIds, user, sessionMs] = await Promise.all([getLocale(), getSavedIds(), getCurrentUser(), getSessionRemainingMs()]);
  const viewer = user && !isStaff(user.role) ? { id: user.id, gender: user.gender } : null;
  return (
    <html lang={locale} className={`${inter.variable} ${hindSiliguri.variable}`}>
      <body className={`flex min-h-dvh flex-col antialiased ${locale === "bn" ? "font-bangla" : "font-sans"}`}>
        <I18nProvider locale={locale}>
          <JsonLd data={siteJsonLd()} />
          <Navbar />
          <FavoritesProvider savedIds={savedIds}>
            <MismatchAlertProvider viewer={viewer}>
              <ConfirmProvider>
                <main className="flex-1">{children}</main>
              </ConfirmProvider>
            </MismatchAlertProvider>
          </FavoritesProvider>
          <Footer />
          <Analytics />
          {sessionMs !== null && <SessionTimer remainingMs={sessionMs} />}
        </I18nProvider>
      </body>
    </html>
  );
}
