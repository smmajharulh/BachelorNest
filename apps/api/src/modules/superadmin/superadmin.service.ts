import { ROLES, type Role, type SuperAdminStatsDTO, type SuperAdminUserUpdateInput } from "@bachelornest/shared";
import { prisma } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";
import { paginationMeta } from "../../utils/response.js";
import { deleteImages } from "../../lib/storage/index.js";
import { suspendUser } from "../admin/admin.service.js";

export async function stats(): Promise<SuperAdminStatsDTO> {
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60_000);
  const [byRole, byPurpose, last30, grouped, passes, openPhoneRequests, repostRequests] = await Promise.all([
    prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
    prisma.payment.groupBy({ by: ["purpose"], where: { status: "SUCCESS" }, _sum: { amountBdt: true } }),
    prisma.payment.aggregate({ where: { status: "SUCCESS", reviewedAt: { gte: monthAgo } }, _sum: { amountBdt: true } }),
    prisma.payment.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.user.count({ where: { contactPassUntil: { gt: new Date() } } }),
    prisma.supportRequest.count({ where: { type: "PHONE_CHANGE", status: "OPEN" } }),
    prisma.listing.count({ where: { status: "ARCHIVED", repostRequestedAt: { not: null } } }),
  ]);

  const usersByRole = Object.fromEntries(ROLES.map((r) => [r, 0])) as Record<Role, number>;
  for (const g of byRole) usersByRole[g.role] = g._count._all;
  const sum = (purpose: string) => byPurpose.find((g) => g.purpose === purpose)?._sum.amountBdt ?? 0;
  const count = (status: string) => grouped.find((g) => g.status === status)?._count._all ?? 0;

  return {
    usersByRole,
    revenueBdt: {
      adPosts: sum("AD_POST"),
      contactPasses: sum("CONTACT_PASS"),
      total: sum("AD_POST") + sum("CONTACT_PASS"),
      last30Days: last30._sum.amountBdt ?? 0,
    },
    payments: { pending: count("PENDING"), approved: count("SUCCESS"), rejected: count("FAILED") },
    activeContactPasses: passes,
    openPhoneRequests,
    repostRequests,
  };
}

export async function listUsers(q: string | undefined, role: Role | undefined, page: number, limit: number) {
  const where = {
    ...(role ? { role } : {}),
    ...(q ? { OR: [{ name: { contains: q } }, { phone: { contains: q } }] } : {}),
  };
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
        email: true,
        firebaseUid: true,
        contactPassUntil: true,
        lastLoginAt: true,
        createdAt: true,
        _count: { select: { listings: true, payments: true } },
      },
      // Staff first, then newest.
      orderBy: [{ role: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);
  return { items: rows, meta: paginationMeta(page, limit, total) };
}

export async function updateUser(superAdminId: string, id: string, input: SuperAdminUserUpdateInput) {
  if (id === superAdminId) throw ApiError.badRequest("You can't change your own super admin account here.");
  const target = await prisma.user.findUnique({ where: { id }, select: { role: true } });
  if (!target) throw ApiError.notFound("User not found");
  if (target.role === "SUPER_ADMIN") throw ApiError.forbidden("Super admin accounts can only be changed from the server.");

  const { email, ...rest } = input;
  if (email) {
    const taken = await prisma.user.findFirst({ where: { email: email.toLowerCase(), NOT: { id } }, select: { id: true } });
    if (taken) throw ApiError.conflict("Another account already uses this email.");
  }
  const user = await prisma.user.update({
    where: { id },
    data: {
      ...rest,
      // A new email means a new Google account: the old link is removed and re-made on next sign-in.
      ...(email !== undefined ? { email: email ? email.toLowerCase() : null, firebaseUid: null } : {}),
    },
    select: { id: true, role: true, isBanned: true, isVerifiedOwner: true, email: true },
  });
  if (input.isBanned) await suspendUser(superAdminId, id);
  return user;
}

/**
 * Deletes an account for good. Its ads, messages, saved places, reports, support requests and logins go with it
 * (onDelete: Cascade), and so do its photos and ID card. Payments stay, without a user, so income totals don't change.
 */
export async function deleteUser(superAdminId: string, id: string) {
  if (id === superAdminId) throw ApiError.badRequest("You can't delete your own account.");
  const target = await prisma.user.findUnique({
    where: { id },
    select: {
      role: true,
      phone: true,
      avatarPublicId: true,
      avatarStorage: true,
      idCardPublicId: true,
      idCardStorage: true,
      listings: { select: { images: { select: { publicId: true, storage: true } } } },
    },
  });
  if (!target) throw ApiError.notFound("User not found");
  if (target.role === "SUPER_ADMIN") throw ApiError.forbidden("Super admin accounts can only be changed from the server.");

  await prisma.$transaction([
    // Before the delete, so it fails instead of losing payments if the database isn't migrated yet.
    prisma.payment.updateMany({ where: { userId: id }, data: { userId: null } }),
    prisma.otpCode.deleteMany({ where: { phone: target.phone } }),
    prisma.user.delete({ where: { id } }),
  ]);

  // Files last: if the delete above fails, nothing is lost.
  await deleteImages([
    ...target.listings.flatMap((l) => l.images),
    ...(target.avatarPublicId && target.avatarStorage ? [{ storage: target.avatarStorage, publicId: target.avatarPublicId }] : []),
    ...(target.idCardPublicId && target.idCardStorage
      ? [{ storage: target.idCardStorage, publicId: target.idCardPublicId, private: true }]
      : []),
  ]);
}
