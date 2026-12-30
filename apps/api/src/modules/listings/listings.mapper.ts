import type { GenderGate, ListingCardDTO, ListingDetailDTO } from "@bachelornest/shared";
import { Prisma } from "../../generated/prisma/client.js";

/** Prisma `include` needed to build a ListingCardDTO. */
export const cardInclude = {
  area: { select: { slug: true, name: true, nameBn: true } },
  images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
} satisfies Prisma.ListingInclude;

export const detailInclude = {
  area: { select: { slug: true, name: true, nameBn: true } },
  images: { orderBy: { sortOrder: "asc" }, select: { id: true, url: true, sortOrder: true } },
  amenities: { include: { amenity: true } },
  landmarks: { include: { landmark: { select: { id: true, slug: true, shortName: true, name: true } } } },
  owner: { select: { id: true, name: true, phone: true, isVerifiedOwner: true, createdAt: true } },
} satisfies Prisma.ListingInclude;

type CardRow = Prisma.ListingGetPayload<{ include: typeof cardInclude }>;
type DetailRow = Prisma.ListingGetPayload<{ include: typeof detailInclude }>;

const iso = (d: Date | null) => (d ? d.toISOString() : null);

/** Shown on a draft that has no area yet. */
const NO_AREA = { slug: "", name: "No area yet", nameBn: "এলাকা বাছাই করা হয়নি" };

export function toCard(l: CardRow | DetailRow): ListingCardDTO {
  return {
    id: l.id,
    ownerId: l.ownerId,
    slug: l.slug,
    title: l.title,
    type: l.type,
    rent: l.rent,
    genderPref: l.genderPref,
    tenantPref: l.tenantPref,
    availableSeats: l.availableSeats,
    availableFrom: l.availableFrom.toISOString(),
    mealSystem: l.mealSystem,
    isFeatured: l.isFeatured,
    status: l.status,
    coverUrl: l.images[0]?.url ?? null,
    area: l.area ?? NO_AREA,
    createdAt: l.createdAt.toISOString(),
    publishedAt: iso(l.publishedAt),
    expiresAt: iso(l.expiresAt),
    viewCount: l.viewCount,
    rejectionReason: l.rejectionReason,
    archive:
      l.status === "ARCHIVED"
        ? {
            reason: l.archiveReason,
            archivedAt: iso(l.archivedAt),
            requestedAt: iso(l.repostRequestedAt),
            requestMessage: l.repostMessage,
            declineReason: l.repostDeclineReason,
          }
        : null,
  };
}

export function toDetail(
  l: DetailRow,
  viewer: {
    loggedIn: boolean;
    canContact: boolean;
    isOwner: boolean;
    isFavorite: boolean;
    genderGate?: GenderGate;
    idCardRequired?: boolean;
  },
): ListingDetailDTO {
  const gate = viewer.genderGate ?? null;
  const idCardRequired = viewer.idCardRequired ?? false;
  const blocked = !!gate || idCardRequired;
  // Phone + address: logged in AND gender + ID card rules pass AND (owner, staff, contact pass, or the site is free).
  const showContact = viewer.loggedIn && !blocked && viewer.canContact;
  return {
    ...toCard(l),
    genderPref: viewer.loggedIn ? l.genderPref : null,
    description: l.description,
    deposit: l.deposit,
    serviceCharge: l.serviceCharge,
    utilitiesIncluded: l.utilitiesIncluded,
    areaId: l.areaId,
    addressLine: showContact ? l.addressLine : null,
    lat: l.lat?.toString() ?? null,
    lng: l.lng?.toString() ?? null,
    totalSeats: l.totalSeats,
    bedrooms: l.bedrooms,
    bathrooms: l.bathrooms,
    floor: l.floor,
    images: l.images,
    amenities: l.amenities.map((a) => a.amenity),
    landmarks: l.landmarks.map((x) => x.landmark),
    owner: {
      id: l.owner.id,
      name: l.owner.name,
      isVerifiedOwner: l.owner.isVerifiedOwner,
      memberSince: l.owner.createdAt.toISOString(),
      phone: showContact ? l.owner.phone : null,
    },
    isOwner: viewer.isOwner,
    isFavorite: viewer.isFavorite,
    // The gender rule comes first: no point offering a contact pass for an ad the viewer can't use.
    contactLocked: viewer.loggedIn && !blocked && !viewer.canContact,
    genderGate: gate,
    idCardRequired,
  };
}
