import { baseOpenGraph } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAreas, getLandmarks } from "@/lib/reference-data";
import { getI18n } from "@/i18n/server";
import { LandingPage } from "@/components/seo/LandingPage";

type Props = { params: Promise<{ landmark: string }> };

async function find(slug: string) {
  const [landmarks, areas] = await Promise.all([getLandmarks(), getAreas()]);
  const landmark = landmarks.find((l) => l.slug === slug);
  if (!landmark) return null;
  const allAreas = areas.flatMap((a) => [a, ...(a.children ?? [])]);
  return { landmark, landmarks, area: allAreas.find((a) => a.id === landmark.areaId) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await find((await params).landmark).catch(() => null);
  if (!found) return { title: "Not found" };
  const { landmark } = found;
  const title = `Bachelor seats & rooms near ${landmark.shortName} (${landmark.name})`;
  const description = `Find seats, rooms, sublets and flats for rent near ${landmark.name}, Dhaka. Student-friendly to-let ads with rent, photos and owner contact on BachelorNest.`;
  const path = `/near/${landmark.slug}`;
  return { title, description, alternates: { canonical: path }, openGraph: { ...baseOpenGraph, title, description, url: path } };
}

export default async function NearPage({ params }: Props) {
  const [found, { locale }] = await Promise.all([find((await params).landmark).catch(() => null), getI18n()]);
  if (!found) notFound();
  const { landmark, landmarks, area } = found;
  const bn = locale === "bn";
  const isPlace = landmark.type === "UNIVERSITY" || landmark.type === "COLLEGE";

  const heading = bn
    ? `${landmark.shortName}-এর কাছে ব্যাচেলর সিট ও রুম`
    : `Bachelor seats & rooms near ${landmark.shortName}`;
  const intro = bn
    ? `${landmark.name}${area ? ` (${area.nameBn})` : ""}-এর কাছাকাছি ভাড়ার বিজ্ঞাপন। ${isPlace ? "ক্লাসে হেঁটে বা অল্প সময়ে যাওয়া যায় এমন বাসা খুঁজুন।" : "অফিসের কাছে থেকে যাতায়াতের সময় বাঁচান।"}`
    : `To-let ads near ${landmark.name}${area ? ` in ${area.name}` : ""}. ${isPlace ? "Find a place within walking or short commuting distance of campus." : "Live close to work and save hours of Dhaka traffic."}`;

  return (
    <LandingPage
      locale={locale}
      heading={heading}
      intro={intro}
      placeName={bn ? `${landmark.shortName} এলাকা` : `the ${landmark.shortName} area`}
      breadcrumbs={[
        { href: "/", label: bn ? "হোম" : "Home" },
        ...(area ? [{ href: `/rent/${area.slug}`, label: bn ? area.nameBn : area.name }] : []),
        { href: `/near/${landmark.slug}`, label: landmark.shortName },
      ]}
      query={`near=${encodeURIComponent(landmark.slug)}`}
      seeAllHref={`/listings?near=${landmark.slug}`}
      related={[
        ...(area ? [{ href: `/rent/${area.slug}`, label: bn ? `${area.nameBn}-এর সব বিজ্ঞাপন` : `All of ${area.name}` }] : []),
        ...landmarks.filter((l) => l.slug !== landmark.slug).map((l) => ({ href: `/near/${l.slug}`, label: l.shortName })),
      ]}
      relatedTitle={bn ? "অন্যান্য বিশ্ববিদ্যালয় ও এলাকা" : "Other universities & hubs"}
    />
  );
}
