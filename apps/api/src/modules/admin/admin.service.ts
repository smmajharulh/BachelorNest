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
import { cardInclude, toCard } from "../listings/listings.mapper.js";

export async function stats(): Promise<AdminStatsDTO> {
  const [users, newUsers, grouped, openReports, pendingPayments] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60_000) } } }),
    prisma.listing.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.report.count({ where: { status: "OPEN" } }),
    prisma.payment.count({ where: { status: "PENDING" } }),
  ]);

  const listings = Object.fromEntries(LISTING_STATUSES.map((s) => [s, 0])) as Record<ListingStatus, number>;
  for (const g of grouped) listings[g.status] = g._count._all;
  return { users, newUsersLast7Days: newUsers, listings, openReports, pendingPayments };
}

export async function listListings(status: ListingStatus, page: number, limit: number) {
  const where = { status };
  const [total, rows] = await prisma.$transaction([
    prisma.listing.count({ where }),
    prisma.listing.findMany({
      where,
      include: { ...cardInclude, owner: { select: { id: true, name: true, phone: true, createdAt: true } } },
      orderBy: { createdAt: status === "PENDING" ? "asc" : "desc" }, // oldest pending first
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);
  return {
    items: rows.map((r) => ({ ...toCard(r), owner: r.owner })),
    meta: paginationMeta(page, limit, total),
  };
}

export async function moderate(id: string, input: ModerateListingInput) {
  const l = await prisma.listing.findUnique({ where: { id }, select: { publishedAt: true } });
  if (!l) throw ApiError.notFound("Listing not found");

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

export async function updateUser(
  adminId: string,
  id: string,
  data: { isBanned?: boolean; isVerifiedOwner?: boolean },
) {
  if (id === adminId && data.isBanned) throw ApiError.badRequest("You can't ban yourself");
  const target = await prisma.user.findUnique({ where: { id }, select: { role: true } });
  if (!target) throw ApiError.notFound("User not found");
  // Only the super admin manages admin accounts.
  if (isStaff(target.role)) throw ApiError.forbidden("Only the super admin can change admin accounts.");
  const user = await prisma.user.update({ where: { id }, data, select: { id: true, isBanned: true, isVerifiedOwner: true } });
  if (data.isBanned) await suspendUser(id);
  return user;
}

/** Log the user out everywhere and hide their ads. */
export async function suspendUser(id: string) {
  await prisma.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
  await prisma.listing.updateMany({
    where: { ownerId: id, status: { in: ["ACTIVE", "PENDING", "AWAITING_PAYMENT"] } },
    data: { status: "REJECTED", rejectionReason: "Account suspended" },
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
