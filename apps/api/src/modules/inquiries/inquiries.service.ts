import type { CreateInquiryInput, InquiryDTO, UpdateInquiryInput } from "@bachelornest/shared";
import { prisma } from "../../config/db.js";
import type { AuthUser } from "../../middleware/auth.js";
import { genderMismatchError, viewerContactRules } from "../listings/listings.service.js";
import { ApiError } from "../../utils/ApiError.js";

const DAY = 24 * 60 * 60_000;
const MAX_PER_DAY = 20;

const listingSelect = {
  id: true,
  slug: true,
  title: true,
  images: { orderBy: { sortOrder: "asc" as const }, take: 1, select: { url: true } },
};

export async function create(listingId: string, user: AuthUser, input: CreateInquiryInput) {
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { ownerId: true, status: true, genderPref: true },
  });
  if (!listing || listing.status !== "ACTIVE") throw ApiError.notFound("This listing is not available");
  if (listing.ownerId === user.id) throw ApiError.badRequest("You can't send an inquiry to your own ad");
  const { genderGate: gate, idCardRequired } = await viewerContactRules(listing.genderPref, user);
  if (gate === "NEEDS_GENDER") throw ApiError.forbidden("Set your gender in your profile before contacting this owner.");
  if (gate === "MISMATCH") throw genderMismatchError(listing.genderPref);
  if (idCardRequired) {
    throw ApiError.forbidden("Add your occupation and university / job ID card in your profile before contacting owners.");
  }

  const since = new Date(Date.now() - DAY);
  const [sameListing, today] = await Promise.all([
    prisma.inquiry.count({ where: { listingId, senderId: user.id, createdAt: { gte: since } } }),
    prisma.inquiry.count({ where: { senderId: user.id, createdAt: { gte: since } } }),
  ]);
  if (sameListing > 0) throw ApiError.tooMany("You already contacted this owner today. Please wait for a reply.");
  if (today >= MAX_PER_DAY) throw ApiError.tooMany("Daily message limit reached. Try again tomorrow.");

  return prisma.inquiry.create({
    data: { listingId, senderId: user.id, message: input.message, phoneShared: input.shareMyPhone },
    select: { id: true, status: true, createdAt: true },
  });
}

/** Landlord inbox: inquiries on any of my listings. */
export async function received(userId: string): Promise<InquiryDTO[]> {
  const rows = await prisma.inquiry.findMany({
    where: { listing: { ownerId: userId } },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      listing: { select: listingSelect },
      sender: { select: { id: true, name: true, phone: true, isVerifiedOwner: true } },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    message: r.message,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    listing: { id: r.listing.id, slug: r.listing.slug, title: r.listing.title, coverUrl: r.listing.images[0]?.url ?? null },
    sender: {
      id: r.sender.id,
      name: r.sender.name,
      phone: r.phoneShared ? r.sender.phone : null,
      isVerified: r.sender.isVerifiedOwner,
    },
  }));
}

/** Tenant: inquiries I sent. */
export async function sent(userId: string): Promise<InquiryDTO[]> {
  const rows = await prisma.inquiry.findMany({
    where: { senderId: userId },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { listing: { select: { ...listingSelect, owner: { select: { name: true, isVerifiedOwner: true } } } } },
  });
  return rows.map((r) => ({
    id: r.id,
    message: r.message,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    listing: { id: r.listing.id, slug: r.listing.slug, title: r.listing.title, coverUrl: r.listing.images[0]?.url ?? null },
    owner: { name: r.listing.owner.name, isVerified: r.listing.owner.isVerifiedOwner },
  }));
}

export function unreadCount(userId: string) {
  return prisma.inquiry.count({ where: { status: "NEW", listing: { ownerId: userId } } });
}

/** Only the listing owner can change an inquiry's status. */
export async function updateStatus(id: string, user: AuthUser, input: UpdateInquiryInput) {
  const inquiry = await prisma.inquiry.findUnique({
    where: { id },
    select: { listing: { select: { ownerId: true } } },
  });
  if (!inquiry) throw ApiError.notFound("Inquiry not found");
  if (inquiry.listing.ownerId !== user.id) throw ApiError.forbidden();
  return prisma.inquiry.update({ where: { id }, data: { status: input.status }, select: { id: true, status: true } });
}
