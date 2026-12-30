import {
  LIMITS,
  LISTING_STATUSES,
  isStaff,
  type AdminStatsDTO,
  type AdminUpdateProfileInput,
  type ListingStatus,
  type ModerateListingInput,
} from "@bachelornest/shared";
import { prisma } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";
import { paginationMeta } from "../../utils/response.js";
import type { AuthUser } from "../../middleware/auth.js";
import { applyProfileUpdate, publicUserSelect, removeAvatar, removeIdCard } from "../users/users.service.js";
import { getSettings } from "../settings/settings.service.js";
import { cardInclude, toCard } from "../listings/listings.mapper.js";

export async function stats(): Promise<AdminStatsDTO> {
  const [users, newUsers, grouped, openReports, pendingPayments, openSupport, repostRequests] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60_000) } } }),
    prisma.listing.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.report.count({ where: { status: "OPEN" } }),
    prisma.payment.count({ where: { status: "PENDING" } }),
    prisma.supportRequest.count({ where: { type: "PROBLEM", status: "OPEN" } }),
    prisma.listing.count({ where: { status: "ARCHIVED", repostRequestedAt: { not: null } } }),
  ]);

  const listings = Object.fromEntries(LISTING_STATUSES.map((s) => [s, 0])) as Record<ListingStatus, number>;
  for (const g of grouped) listings[g.status] = g._count._all;
  return { users, newUsersLast7Days: newUsers, listings, openReports, pendingPayments, openSupport, repostRequests };
}

export async function listListings(status: ListingStatus, page: number, limit: number) {
  const where = { status };
  const [total, rows] = await prisma.$transaction([
    prisma.listing.count({ where }),
    prisma.listing.findMany({
      where,
      include: { ...cardInclude, owner: { select: { id: true, name: true, phone: true, createdAt: true } } },
      orderBy:
        status === "ARCHIVED"
          ? [{ repostRequestedAt: "desc" }, { archivedAt: "desc" }] // ads waiting for an answer come first
          : { createdAt: status === "PENDING" ? "asc" : "desc" }, // oldest pending first
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);
  return {
    items: rows.map((r) => ({ ...toCard(r), owner: r.owner })),
    meta: paginationMeta(page, limit, total),
  };
}

const NOT_ARCHIVED = {
  archivedAt: null,
  archivedById: null,
  archiveReason: null,
  repostRequestedAt: null,
  repostMessage: null,
  repostDeclineReason: null,
};

/**
 * Puts an archived ad back. Time that was already paid for (or is still running) is kept; otherwise the ad
 * follows the usual repost rule: 30 new days, after a payment when fees are on.
 */
async function restoreArchived(id: string) {
  const l = await prisma.listing.findUniqueOrThrow({
    where: { id },
    select: { publishedAt: true, expiresAt: true, owner: { select: { role: true, isBanned: true } } },
  });
  if (l.owner.isBanned) throw ApiError.badRequest("This ad's owner is banned. Unban them first.");
  const now = new Date();
  const running = !!l.publishedAt && !!l.expiresAt && l.expiresAt > now;
  const mustPay =
    !running &&
    !isStaff(l.owner.role) &&
    (await getSettings()).feesEnabled &&
    // A first posting that was paid before the ad was archived doesn't pay again.
    (!!l.publishedAt || !(await prisma.payment.count({ where: { listingId: id, purpose: "AD_POST", status: "SUCCESS" } })));

  const { count } = await prisma.listing.updateMany({
    where: { id, status: "ARCHIVED" },
    data: {
      ...NOT_ARCHIVED,
      rejectionReason: null,
      ...(mustPay
        ? // Approved already, so the ad goes live as soon as its payment is confirmed.
          { status: "AWAITING_PAYMENT", publishedAt: l.publishedAt ?? now }
        : {
            status: "ACTIVE",
            publishedAt: l.publishedAt ?? now,
            expiresAt: running ? l.expiresAt : new Date(now.getTime() + LIMITS.LISTING_EXPIRY_DAYS * 24 * 60 * 60_000),
          }),
    },
  });
  if (!count) throw ApiError.conflict("This ad is no longer archived.");
  return prisma.listing.findUniqueOrThrow({ where: { id }, select: { id: true, status: true } });
}

export async function moderate(adminId: string, id: string, input: ModerateListingInput) {
  const l = await prisma.listing.findUnique({ where: { id }, select: { publishedAt: true, status: true } });
  if (!l) throw ApiError.notFound("Listing not found");
  if (l.status === "DRAFT") throw ApiError.badRequest("This ad is still a draft. Its owner has to submit it first.");

  if (input.action === "ARCHIVE") {
    const { count } = await prisma.listing.updateMany({
      where: { id, status: { notIn: ["ARCHIVED", "DRAFT"] } },
      data: { ...NOT_ARCHIVED, status: "ARCHIVED", archivedAt: new Date(), archivedById: adminId, archiveReason: input.reason },
    });
    if (!count) throw ApiError.conflict("This ad is already archived.");
    return { id, status: "ARCHIVED" as const };
  }

  if (input.action === "DECLINE_REPOST") {
    const { count } = await prisma.listing.updateMany({
      where: { id, status: "ARCHIVED", repostRequestedAt: { not: null } },
      data: { repostRequestedAt: null, repostDeclineReason: input.reason },
    });
    if (!count) throw ApiError.conflict("There is no open repost request for this ad.");
    return { id, status: "ARCHIVED" as const };
  }

  if (l.status === "ARCHIVED") {
    if (input.action === "APPROVE") return restoreArchived(id);
    // Rejecting would let the owner send it back to review without asking.
    throw ApiError.badRequest("This ad is archived. Put it back first, or leave it archived.");
  }

  if (input.action === "APPROVE") {
    return prisma.listing.update({
      where: { id },
      data: {
        status: "ACTIVE",
        rejectionReason: null,
        publishedAt: l.publishedAt ?? new Date(),
        expiresAt: new Date(Date.now() + LIMITS.LISTING_EXPIRY_DAYS * 24 * 60 * 60_000),
      },
      select: { id: true, status: true },
    });
  }
  return prisma.listing.update({
    where: { id },
    data: { status: "REJECTED", rejectionReason: input.reason },
    select: { id: true, status: true },
  });
}

export async function listUsers(q: string | undefined, page: number, limit: number) {
  const where = q ? { OR: [{ name: { contains: q } }, { phone: { contains: q } }] } : {};
  const [total, rows] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        phone: true,
        role: true,
        isBanned: true,
        isVerifiedOwner: true,
        createdAt: true,
        occupation: true,
        idCardUploadedAt: true,
        _count: { select: { listings: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);
  return { items: rows, meta: paginationMeta(page, limit, total) };
}

export async function updateUser(adminId: string, id: string, data: { isBanned: boolean }) {
  if (id === adminId && data.isBanned) throw ApiError.badRequest("You can't ban yourself");
  const target = await prisma.user.findUnique({ where: { id }, select: { role: true } });
  if (!target) throw ApiError.notFound("User not found");
  // Only the super admin manages admin accounts.
  if (isStaff(target.role)) throw ApiError.forbidden("Only the super admin can change admin accounts.");
  const user = await prisma.user.update({ where: { id }, data, select: { id: true, isBanned: true } });
  if (data.isBanned) await suspendUser(adminId, id);
  return user;
}

/**
 * Log the user out everywhere and archive every ad they posted (drafts were never public). Unbanning doesn't put
 * the ads back: the owner asks to repost them, or an admin does it.
 */
export async function suspendUser(adminId: string, id: string) {
  await prisma.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
  await prisma.listing.updateMany({
    where: { ownerId: id, status: { notIn: ["ARCHIVED", "DRAFT"] } },
    data: { ...NOT_ARCHIVED, status: "ARCHIVED", archivedAt: new Date(), archivedById: adminId, archiveReason: "Account suspended" },
  });
}

// ───────────────────────── Edit a tenant's / landlord's profile

/**
 * Who an admin may edit: tenants and landlords. Admin accounts only by the super admin;
 * the super admin's own account only from their own profile page.
 */
async function assertCanEditUser(actor: AuthUser, id: string) {
  const target = await prisma.user.findUnique({ where: { id }, select: { role: true } });
  if (!target) throw ApiError.notFound("User not found");
  if (target.role === "SUPER_ADMIN" && actor.id !== id) throw ApiError.forbidden("The super admin's profile can't be edited here.");
  if (target.role === "ADMIN" && actor.role !== "SUPER_ADMIN" && actor.id !== id) {
    throw ApiError.forbidden("Only the super admin can change admin accounts.");
  }
}

export async function getUserProfile(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { ...publicUserSelect, lastLoginAt: true, _count: { select: { listings: true } } },
  });
  if (!user) throw ApiError.notFound("User not found");
  return user;
}

export async function editUserProfile(actor: AuthUser, id: string, input: AdminUpdateProfileInput) {
  await assertCanEditUser(actor, id);
  return applyProfileUpdate(id, input);
}

export async function removeUserAvatar(actor: AuthUser, id: string) {
  await assertCanEditUser(actor, id);
  return removeAvatar(id);
}

export async function removeUserIdCard(actor: AuthUser, id: string) {
  await assertCanEditUser(actor, id);
  return removeIdCard(id);
}
