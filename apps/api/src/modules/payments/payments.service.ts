import {
  LIMITS,
  isStaff,
  type CreatePaymentInput,
  type PaymentDTO,
  type PaymentMethod,
  type PaymentStatus,
  type ReviewPaymentInput,
} from "@bachelornest/shared";
import { prisma } from "../../config/db.js";
import { Prisma } from "../../generated/prisma/client.js";
import type { AuthUser } from "../../middleware/auth.js";
import { ApiError } from "../../utils/ApiError.js";
import { paginationMeta } from "../../utils/response.js";
import { getSettings } from "../settings/settings.service.js";

const DAY = 24 * 60 * 60_000;

const paymentSelect = {
  id: true,
  purpose: true,
  amountBdt: true,
  gateway: true,
  senderPhone: true,
  transactionId: true,
  status: true,
  adminNote: true,
  createdAt: true,
  reviewedAt: true,
  listing: { select: { id: true, slug: true, title: true, status: true } },
} satisfies Prisma.PaymentSelect;

const staffSelect = {
  ...paymentSelect,
  user: { select: { id: true, name: true, phone: true, role: true } },
} satisfies Prisma.PaymentSelect;

function toDTO(p: Prisma.PaymentGetPayload<{ select: typeof paymentSelect }> & { user?: PaymentDTO["user"] | null }): PaymentDTO {
  return {
    id: p.id,
    purpose: p.purpose,
    amountBdt: p.amountBdt,
    method: p.gateway.toUpperCase() as PaymentMethod,
    senderPhone: p.senderPhone,
    transactionId: p.transactionId,
    status: p.status,
    adminNote: p.adminNote,
    createdAt: p.createdAt.toISOString(),
    reviewedAt: p.reviewedAt?.toISOString() ?? null,
    listing: p.listing,
    ...(p.user ? { user: p.user } : {}),
  };
}

/** Does this viewer currently see landlords' phone numbers and addresses? */
export async function hasContactAccess(viewer: AuthUser | undefined) {
  if (!viewer) return false;
  if (isStaff(viewer.role)) return true;
  const settings = await getSettings();
  if (!settings.feesEnabled) return true;
  const u = await prisma.user.findUnique({ where: { id: viewer.id }, select: { contactPassUntil: true } });
  return !!u?.contactPassUntil && u.contactPassUntil > new Date();
}

export async function create(user: AuthUser, input: CreatePaymentInput) {
  const settings = await getSettings();
  if (!settings.feesEnabled) throw ApiError.badRequest("BachelorNest is free right now — no payment needed.");
  const number = input.method === "BKASH" ? settings.bkashNumber : settings.nagadNumber;
  if (!number) throw ApiError.badRequest(`${input.method === "BKASH" ? "bKash" : "Nagad"} payments aren't open yet. Try the other option.`);

  let amountBdt: number;
  if (input.purpose === "AD_POST") {
    const listing = await prisma.listing.findUnique({ where: { id: input.listingId! }, select: { ownerId: true, status: true } });
    if (!listing || listing.ownerId !== user.id) throw ApiError.notFound("Ad not found");
    if (listing.status !== "AWAITING_PAYMENT") throw ApiError.badRequest("This ad doesn't need a payment.");
    const waiting = await prisma.payment.count({ where: { listingId: input.listingId!, status: "PENDING" } });
    if (waiting) throw ApiError.conflict("You already sent a payment for this ad. We're checking it.");
    amountBdt = settings.adFeeBdt;
  } else {
    if (isStaff(user.role)) throw ApiError.badRequest("Staff accounts already see all contacts.");
    const waiting = await prisma.payment.count({ where: { userId: user.id, purpose: "CONTACT_PASS", status: "PENDING" } });
    if (waiting) throw ApiError.conflict("You already sent a payment for a contact pass. We're checking it.");
    amountBdt = settings.passFeeBdt;
  }

  try {
    const row = await prisma.payment.create({
      data: {
        userId: user.id,
        purpose: input.purpose,
        listingId: input.purpose === "AD_POST" ? input.listingId! : null,
        amountBdt,
        gateway: input.method.toLowerCase(),
        senderPhone: input.senderPhone,
        transactionId: input.trxId,
      },
      select: paymentSelect,
    });
    return toDTO(row);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      throw ApiError.conflict("This Transaction ID has already been used.");
    }
    throw e;
  }
}

export async function listMine(userId: string) {
  const rows = await prisma.payment.findMany({
    where: { userId },
    select: paymentSelect,
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return rows.map(toDTO);
}

export async function listForStaff(status: PaymentStatus, page: number, limit: number) {
  const where = { status };
  const [total, rows] = await prisma.$transaction([
    prisma.payment.count({ where }),
    prisma.payment.findMany({
      where,
      select: staffSelect,
      orderBy: { createdAt: status === "PENDING" ? "asc" : "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);
  return { items: rows.map(toDTO), meta: paginationMeta(page, limit, total) };
}

export async function review(reviewerId: string, id: string, input: ReviewPaymentInput) {
  const settings = await getSettings();

  return prisma.$transaction(async (tx) => {
    const p = await tx.payment.findUnique({
      where: { id },
      select: { id: true, status: true, purpose: true, userId: true, listingId: true },
    });
    if (!p) throw ApiError.notFound("Payment not found");
    if (p.status !== "PENDING") throw ApiError.conflict("This payment was already checked.");

    const reviewed = { reviewedById: reviewerId, reviewedAt: new Date() };

    if (input.action === "REJECT") {
      return tx.payment.update({ where: { id }, data: { status: "FAILED", adminNote: input.note, ...reviewed }, select: { id: true, status: true } });
    }

    if (!p.userId) throw ApiError.badRequest("This person's account was deleted. Send the money back and reject the payment.");

    if (p.purpose === "AD_POST" && p.listingId) {
      const l = await tx.listing.findUnique({ where: { id: p.listingId }, select: { status: true, publishedAt: true } });
      if (l?.status === "AWAITING_PAYMENT") {
        // A repost of an ad that was already approved goes straight back live; a new ad goes to review.
        await tx.listing.update({
          where: { id: p.listingId },
          data: l.publishedAt
            ? { status: "ACTIVE", expiresAt: new Date(Date.now() + LIMITS.LISTING_EXPIRY_DAYS * DAY) }
            : { status: "PENDING" },
        });
      } else if (l?.status === "ARCHIVED" && l.publishedAt) {
        // Archived while the payment was being checked: keep the paid days for when an admin puts it back.
        await tx.listing.update({
          where: { id: p.listingId },
          data: { expiresAt: new Date(Date.now() + LIMITS.LISTING_EXPIRY_DAYS * DAY) },
        });
      }
    }

    if (p.purpose === "CONTACT_PASS") {
      const u = await tx.user.findUniqueOrThrow({ where: { id: p.userId }, select: { contactPassUntil: true } });
      // Buying again while a pass is running adds the days on top.
      const from = u.contactPassUntil && u.contactPassUntil > new Date() ? u.contactPassUntil : new Date();
      await tx.user.update({ where: { id: p.userId }, data: { contactPassUntil: new Date(from.getTime() + settings.passDays * DAY) } });
    }

    return tx.payment.update({ where: { id }, data: { status: "SUCCESS", adminNote: null, ...reviewed }, select: { id: true, status: true } });
  });
}
