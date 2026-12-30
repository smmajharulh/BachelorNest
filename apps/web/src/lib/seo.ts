import { GENDER_PREF_LABELS, LISTING_TYPE_LABELS, type ListingDetailDTO, type ListingType } from "@bachelornest/shared";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** URL-friendly type slugs for /rent/[area]/[type] pages. */
export const TYPE_SLUGS: Record<string, ListingType> = {
  seat: "SEAT",
  room: "ROOM",
  flat: "FLAT",
};

export const TYPE_SLUG_OF: Record<ListingType, string> = {
  SEAT: "seat",
  ROOM: "room",
  FLAT: "flat",
};

/** Plural English nouns for SEO titles. */
export const TYPE_PLURAL: Record<ListingType, { en: string; bn: string }> = {
  SEAT: { en: "Seats", bn: "সিট" },
  ROOM: { en: "Rooms", bn: "রুম" },
  FLAT: { en: "Flats", bn: "ফ্ল্যাট" },
};

export const SITE_NAME = "BachelorNest";

/** Service area for local search and AI answers: Bashundhara R/A, Dhaka (centre of the blocks). */
export const SERVICE_AREA = {
  name: "Bashundhara R/A",
  city: "Dhaka",
  region: "Dhaka Division",
  regionCode: "BD-13",
  country: "BD",
  postalCode: "1229",
  lat: 23.8193,
  lng: 90.4526,
} as const;

export const DEFAULT_DESCRIPTION =
  "Find bachelor-friendly seats, rooms and flats for rent in Bashundhara R/A, Dhaka and nearby Kuril, Kuratoli and Vatara — close to NSU, IUB and AIUB. Every ad is checked before it goes live.";

/** Absolute URL for a site path. */
export const absoluteUrl = (path = "/") => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

/** Organization + WebSite (with site search) — sitewide entity data for search engines and AI assistants. */
export function siteJsonLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": absoluteUrl("/#organization"),
      name: SITE_NAME,
      url: SITE_URL,
      logo: absoluteUrl("/icon.svg"),
      description: DEFAULT_DESCRIPTION,
      areaServed: {
        "@type": "Place",
        name: `${SERVICE_AREA.name}, ${SERVICE_AREA.city}, Bangladesh`,
        geo: { "@type": "GeoCoordinates", latitude: SERVICE_AREA.lat, longitude: SERVICE_AREA.lng },
      },
      knowsLanguage: ["en", "bn"],
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": absoluteUrl("/#website"),
      name: SITE_NAME,
      url: SITE_URL,
      inLanguage: ["en-BD", "bn-BD"],
      publisher: { "@id": absoluteUrl("/#organization") },
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${absoluteUrl("/listings")}?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
  ];
}

const ACCOMMODATION_TYPE: Record<ListingType, string> = { SEAT: "Accommodation", ROOM: "Room", FLAT: "Apartment" };

/**
 * Structured data for one ad (RealEstateListing + the place + monthly rent offer), plus breadcrumbs.
 * Public facts only: never the address line, phone or exact map pin (those are behind login/contact pass).
 */
export function listingJsonLd(l: ListingDetailDTO) {
  const url = absoluteUrl(`/listings/${l.slug}`);
  const available = l.status === "ACTIVE";
  const place = {
    "@type": ACCOMMODATION_TYPE[l.type],
    name: `${LISTING_TYPE_LABELS[l.type].en} in ${l.area.name}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: `${l.area.name}, ${SERVICE_AREA.city}`,
      addressRegion: SERVICE_AREA.region,
      // 1229 is only certain inside Bashundhara R/A; nearby areas can have another code.
      ...(l.area.slug.startsWith("bashundhara") ? { postalCode: SERVICE_AREA.postalCode } : {}),
      addressCountry: SERVICE_AREA.country,
    },
    ...(l.bedrooms != null ? { numberOfBedrooms: l.bedrooms, numberOfRooms: l.bedrooms } : {}),
    ...(l.bathrooms != null ? { numberOfBathroomsTotal: l.bathrooms } : {}),
    ...(l.floor != null ? { floorLevel: String(l.floor) } : {}),
    ...(l.type === "SEAT" && l.totalSeats != null ? { occupancy: { "@type": "QuantitativeValue", maxValue: l.totalSeats } } : {}),
    amenityFeature: [
      ...l.amenities.map((a) => ({ "@type": "LocationFeatureSpecification", name: a.name, value: true })),
      { "@type": "LocationFeatureSpecification", name: "Meals available", value: l.mealSystem },
      { "@type": "LocationFeatureSpecification", name: "Utilities included", value: l.utilitiesIncluded },
    ],
    ...(l.landmarks.length ? { containedInPlace: l.landmarks.map((m) => ({ "@type": "Place", name: `Near ${m.name}` })) } : {}),
  };

  return [
    {
      "@context": "https://schema.org",
      "@type": "RealEstateListing",
      "@id": url,
      url,
      name: l.title,
      description: l.description.slice(0, 500),
      ...(l.publishedAt ? { datePosted: l.publishedAt } : {}),
      ...(l.expiresAt ? { expires: l.expiresAt } : {}),
      image: l.images.map((i) => i.url),
      inLanguage: "en-BD",
      audience: { "@type": "PeopleAudience", audienceType: l.genderPref ? `Bachelors (${GENDER_PREF_LABELS[l.genderPref].en})` : "Bachelors" },
      about: place,
      offers: {
        "@type": "Offer",
        businessFunction: "http://purl.org/goodrelations/v1#LeaseOut",
        price: l.rent,
        priceCurrency: "BDT",
        priceSpecification: { "@type": "UnitPriceSpecification", price: l.rent, priceCurrency: "BDT", unitCode: "MON", unitText: "month" },
        availability: available ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
        availabilityStarts: l.availableFrom,
        url,
      },
      provider: { "@id": absoluteUrl("/#organization") },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
        { "@type": "ListItem", position: 2, name: l.area.name, item: absoluteUrl(`/rent/${l.area.slug}`) },
        { "@type": "ListItem", position: 3, name: l.title, item: url },
      ],
    },
  ];
}

/**
 * Spread into a page's `openGraph`: Next replaces (not merges) the parent's openGraph,
 * so pages that set their own would otherwise lose the site name and share image.
 */
export const baseOpenGraph = {
  type: "website" as const,
  siteName: SITE_NAME,
  locale: "en_BD",
  images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: `${SITE_NAME} — bachelor rentals in Bashundhara R/A, Dhaka` }],
};
