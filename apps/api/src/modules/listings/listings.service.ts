import {
  LIMITS,
  canPostAds,
  genderGate,
  isStaff,
  type CreateListingInput,
  type GenderGate,
  type GenderPref,
  type ListingSearchQuery,
  type UpdateListingInput,
} from "@bachelornest/shared";
import { prisma } from "../../config/db.js";
import { Prisma } from "../../generated/prisma/client.js";
import { shortId } from "../../lib/crypto.js";
import { deleteImages } from "../../lib/storage/index.js";
import type { AuthUser } from "../../middleware/auth.js";
import { ApiError } from "../../utils/ApiError.js";
import { paginationMeta } from "../../utils/response.js";
import { cardInclude, detailInclude, toCard, toDetail } from "./listings.mapper.js";
import { hasContactAccess } from "../payments/payments.service.js";
import { getSettings } from "../settings/settings.service.js";

const DAY = 24 * 60 * 60_000;

function slugify(title: string) {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "") // Bangla titles become empty → fallback below
    .trim()
    .replace(/[\s-]+/g, "-")
    .slice(0, 60)
    .replace(/-$/, "");
  return `${base || "listing"}-${shortId()}`;
}

/** Only these are visible in public search. */
function publicWhere(): Prisma.ListingWhereInput {
  return { status: "ACTIVE", OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] };
}

// ───────────────────────── Search

export async function search(q: ListingSearchQuery) {
  const and: Prisma.ListingWhereInput[] = [publicWhere()];

  if (q.area) {
    const area = await prisma.area.findUnique({
      where: { slug: q.area },
      select: { id: true, children: { select: { id: true } } },
    });
    if (!area) return { items: [], meta: paginationMeta(q.page, q.limit, 0) };
    and.push({ areaId: { in: [area.id, ...area.children.map((c) => c.id)] } });
  }
  if (q.near) and.push({ landmarks: { some: { landmark: { slug: q.near } } } });
  if (q.type) and.push({ type: q.type });
  // "Male" search also shows listings open to anyone.
  if (q.gender && q.gender !== "ANY") and.push({ genderPref: { in: [q.gender, "ANY"] } });
  if (q.tenant && q.tenant !== "ANY") and.push({ tenantPref: { in: [q.tenant, "ANY"] } });
  if (q.minRent !== undefined || q.maxRent !== undefined) {
    and.push({ rent: { gte: q.minRent, lte: q.maxRent } });
  }
  if (q.meal !== undefined) and.push({ mealSystem: q.meal });
  for (const slug of q.amenities ?? []) and.push({ amenities: { some: { amenity: { slug } } } });
  if (q.q) and.push({ OR: [{ title: { contains: q.q } }, { description: { contains: q.q } }] });

  const sortOrder: Prisma.ListingOrderByWithRelationInput[] =
    q.sort === "price_asc"
      ? [{ rent: "asc" }]
      : q.sort === "price_desc"
        ? [{ rent: "desc" }]
        : [{ publishedAt: "desc" }];

  const where: Prisma.ListingWhereInput = { AND: and };
  const [total, rows] = await prisma.$transaction([
    prisma.listing.count({ where }),
    prisma.listing.findMany({
      where,
      include: cardInclude,
      orderBy: [{ isFeatured: "desc" }, ...sortOrder, { id: "asc" }],
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    }),
  ]);

  return { items: rows.map(toCard), meta: paginationMeta(q.page, q.limit, total) };
}

// ───────────────────────── Read

export async function getBySlug(slug: string, viewer?: AuthUser) {
  const listing = await prisma.listing.findUnique({ where: { slug }, include: detailInclude });
  if (!listing) throw ApiError.notFound("Listing not found");

  const isOwner = viewer?.id === listing.ownerId;
  const isAdmin = !!viewer && isStaff(viewer.role);
  const publiclyVisible = listing.status === "ACTIVE" || listing.status === "RENTED";
  if (!publiclyVisible && !isOwner && !isAdmin) throw ApiError.notFound("Listing not found");

  const isFavorite = viewer
    ? !!(await prisma.favorite.findUnique({
        where: { userId_listingId: { userId: viewer.id, listingId: listing.id } },
        select: { listingId: true },
      }))
    : false;

  if (!isOwner && listing.status === "ACTIVE") {
    // Fire-and-forget; a lost view count is not worth failing the request.
    void prisma.listing
      .update({ where: { id: listing.id }, data: { viewCount: { increment: 1 } } })
      .catch(() => {});
  }

  const canContact = isOwner || (await hasContactAccess(viewer));
  const access = await viewerContactRules(listing.genderPref, viewer, isOwner);
  return toDetail(listing, { loggedIn: !!viewer, canContact, isOwner, isFavorite, ...access });
}

/**
 * Rules before a logged-in viewer may see an ad's phone/address or message the owner.
 * Owners and staff are exempt; visitors who aren't logged in get the public view (no contact details anyway)
 * and meet the rules once they sign in.
 *  - genderGate: "Male only" / "Female only" ads need a matching gender (see genderGate in shared).
 *  - idCardRequired: tenants must add their occupation and a university / job ID card photo first.
 */
export async function viewerContactRules(
  adPref: GenderPref,
  viewer: AuthUser | undefined,
  isOwner = false,
): Promise<{ genderGate: GenderGate; idCardRequired: boolean }> {
  if (!viewer || isOwner || isStaff(viewer.role)) return { genderGate: null, idCardRequired: false };
  const u = await prisma.user.findUnique({
    where: { id: viewer.id },
    select: { role: true, gender: true, occupation: true, idCardPublicId: true },
  });
  return {
    genderGate: genderGate(adPref, u?.gender),
    idCardRequired: u?.role === "TENANT" && (!u.occupation || !u.idCardPublicId),
  };
}

/** For the edit form — owner or admin only. */
export async function getForEdit(id: string, user: AuthUser) {
  const listing = await prisma.listing.findUnique({ where: { id }, include: detailInclude });
  if (!listing) throw ApiError.notFound("Listing not found");
  assertCanManage(listing.ownerId, user);
  return toDetail(listing, { loggedIn: true, canContact: true, isOwner: listing.ownerId === user.id, isFavorite: false });
}

export async function listMine(userId: string) {
  const rows = await prisma.listing.findMany({
    where: { ownerId: userId },
    include: cardInclude,
    orderBy: { createdAt: "desc" },
  });
  return rows.map(toCard);
}

// ───────────────────────── Write

async function assertReferencesExist(input: Partial<CreateListingInput>) {
  if (input.areaId !== undefined) {
    const area = await prisma.area.findUnique({ where: { id: input.areaId }, select: { id: true } });
    if (!area) throw ApiError.badRequest("Unknown area");
  }
  if (input.amenityIds?.length) {
    const n = await prisma.amenity.count({ where: { id: { in: input.amenityIds } } });
    if (n !== new Set(input.amenityIds).size) throw ApiError.badRequest("Unknown amenity");
  }
  if (input.landmarkIds?.length) {
    const n = await prisma.landmark.count({ where: { id: { in: input.landmarkIds } } });
    if (n !== new Set(input.landmarkIds).size) throw ApiError.badRequest("Unknown landmark");
  }
  if (
    input.totalSeats !== undefined &&
    input.availableSeats !== undefined &&
    input.availableSeats > input.totalSeats
  ) {
    throw ApiError.badRequest("Available seats can't be more than total seats");
  }
}

function assertCanManage(ownerId: string, user: AuthUser) {
  if (ownerId !== user.id && !isStaff(user.role)) throw ApiError.forbidden();
}

/** Finds or creates the landlord account an admin is posting for. */
async function resolveOnBehalfOwner(onBehalf: NonNullable<CreateListingInput["onBehalf"]>) {
  const existing = await prisma.user.findUnique({
    where: { phone: onBehalf.ownerPhone },
    select: { id: true, isBanned: true, role: true },
  });
  if (existing?.isBanned) throw ApiError.badRequest("That phone number belongs to a suspended account.");
  if (existing) {
    if (existing.role === "TENANT") await prisma.user.update({ where: { id: existing.id }, data: { role: "LANDLORD" } });
    return existing.id;
  }
  const user = await prisma.user.create({
    // isPhoneVerified stays false until the landlord logs in with an OTP themselves.
    data: { phone: onBehalf.ownerPhone, name: onBehalf.ownerName, role: "LANDLORD" },
    select: { id: true },
  });
  return user.id;
}

export async function create(user: AuthUser, input: CreateListingInput) {
  await assertReferencesExist(input);
  const { amenityIds, landmarkIds, onBehalf, ...fields } = input;
  if (!canPostAds(user.role)) {
    throw ApiError.forbidden(
      "Tenant accounts can't post ads. If you have a place to let, switch your account to Landlord in your profile.",
    );
  }
  const isAdmin = isStaff(user.role);
  if (onBehalf && !isAdmin) throw ApiError.forbidden("Only admins can post for another person");

  const ownerId = onBehalf ? await resolveOnBehalfOwner(onBehalf) : user.id;
  const now = new Date();
  // With fees on, a landlord's ad waits for its payment before it goes to review.
  const needsPayment = !isAdmin && (await getSettings()).feesEnabled;

  const listing = await prisma.listing.create({
    data: {
      ...fields,
      slug: slugify(input.title),
      ownerId,
      // Admin-posted ads skip the review queue.
      ...(isAdmin
        ? { status: "ACTIVE" as const, publishedAt: now, expiresAt: new Date(now.getTime() + LIMITS.LISTING_EXPIRY_DAYS * DAY) }
        : { status: needsPayment ? ("AWAITING_PAYMENT" as const) : ("PENDING" as const) }),
      amenities: { create: [...new Set(amenityIds)].map((amenityId) => ({ amenityId })) },
      landmarks: { create: [...new Set(landmarkIds)].map((landmarkId) => ({ landmarkId })) },
    },
    select: { id: true, slug: true, status: true },
  });
  return listing;
}

export async function update(id: string, user: AuthUser, input: UpdateListingInput) {
  const existing = await prisma.listing.findUnique({
    where: { id },
    select: { ownerId: true, status: true, totalSeats: true, availableSeats: true },
  });
  if (!existing) throw ApiError.notFound("Listing not found");
  assertCanManage(existing.ownerId, user);

  await assertReferencesExist({
    ...input,
    totalSeats: input.totalSeats ?? existing.totalSeats ?? undefined,
    availableSeats: input.availableSeats ?? existing.availableSeats ?? undefined,
  });

  const { amenityIds, landmarkIds, ...fields } = input;

  return prisma.$transaction(async (tx) => {
    if (amenityIds) {
      await tx.listingAmenity.deleteMany({ where: { listingId: id } });
      await tx.listingAmenity.createMany({
        data: [...new Set(amenityIds)].map((amenityId) => ({ listingId: id, amenityId })),
      });
    }
    if (landmarkIds) {
      await tx.listingLandmark.deleteMany({ where: { listingId: id } });
      await tx.listingLandmark.createMany({
        data: [...new Set(landmarkIds)].map((landmarkId) => ({ listingId: id, landmarkId })),
      });
    }
    return tx.listing.update({
      where: { id },
      data: {
        ...fields,
        // A rejected ad goes back to the moderation queue after the owner fixes it.
        ...(existing.status === "REJECTED" ? { status: "PENDING", rejectionReason: null } : {}),
      },
      select: { id: true, slug: true, status: true },
    });
  });
}

export async function ownerAction(id: string, user: AuthUser, action: "MARK_RENTED" | "RENEW") {
  const l = await prisma.listing.findUnique({
    where: { id },
    select: { ownerId: true, status: true, publishedAt: true },
  });
  if (!l) throw ApiError.notFound("Listing not found");
  assertCanManage(l.ownerId, user);

  if (action === "MARK_RENTED") {
    if (l.status !== "ACTIVE") throw ApiError.badRequest("Only active listings can be marked as rented");
    return prisma.listing.update({ where: { id }, data: { status: "RENTED" }, select: { id: true, status: true } });
  }

  // RENEW: bring back a previously approved listing for another 30 days.
  if (!["EXPIRED", "RENTED", "ACTIVE"].includes(l.status) || !l.publishedAt) {
    throw ApiError.badRequest("This listing can't be renewed yet");
  }
  // With fees on, every 30-day period is paid: the ad waits for its payment, then goes live.
  if (!isStaff(user.role) && (await getSettings()).feesEnabled) {
    if (l.status === "ACTIVE") throw ApiError.badRequest("You can repost this ad once it expires.");
    return prisma.listing.update({
      where: { id },
      data: { status: "AWAITING_PAYMENT" },
      select: { id: true, status: true, expiresAt: true },
    });
  }
  return prisma.listing.update({
    where: { id },
    data: { status: "ACTIVE", expiresAt: new Date(Date.now() + LIMITS.LISTING_EXPIRY_DAYS * DAY) },
    select: { id: true, status: true, expiresAt: true },
  });
}

export async function remove(id: string, user: AuthUser) {
  const l = await prisma.listing.findUnique({
    where: { id },
    select: { ownerId: true, images: { select: { publicId: true, storage: true } } },
  });
  if (!l) throw ApiError.notFound("Listing not found");
  assertCanManage(l.ownerId, user);

  await prisma.listing.delete({ where: { id } });
  await deleteImages(l.images);
}

/**
 * Hourly housekeeping for the 30-day ad lifetime:
 *  1. any live ad without an expiry date gets one, 30 days from now (safety net — every publish path sets it);
 *  2. live ads past their expiry date become EXPIRED (owners can renew them from their dashboard).
 * Search and detail pages already hide ads the moment expiresAt passes; this makes the status match.
 */
export async function expireOldListings() {
  const now = new Date();
  const { count: dated } = await prisma.listing.updateMany({
    where: { status: "ACTIVE", expiresAt: null },
    data: { expiresAt: new Date(now.getTime() + LIMITS.LISTING_EXPIRY_DAYS * DAY) },
  });
  const { count } = await prisma.listing.updateMany({
    where: { status: "ACTIVE", expiresAt: { lte: now } },
    data: { status: "EXPIRED" },
  });
  return { dated, expired: count };
}
