import type { CreateReportInput, ReportDTO, ReportStatus, ResolveReportInput } from "@bachelornest/shared";
import { prisma } from "../../config/db.js";
import { Prisma } from "../../generated/prisma/client.js";
import type { AuthUser } from "../../middleware/auth.js";
import { ApiError } from "../../utils/ApiError.js";
import { paginationMeta } from "../../utils/response.js";
import { logger } from "../../lib/logger.js";

/** With this many open reports, a live ad is pulled back into the review queue automatically. */
export const AUTO_HIDE_THRESHOLD = 3;

export async function create(listingId: string, user: AuthUser, input: CreateReportInput) {
  const listing = await prisma.listing.findUnique({ where: { id: listingId }, select: { ownerId: true, status: true } });
  if (!listing) throw ApiError.notFound("Listing not found");
  if (listing.ownerId === user.id) throw ApiError.badRequest("You can't report your own ad");

  try {
    await prisma.report.create({
      data: { listingId, reporterId: user.id, reason: input.reason, details: input.details },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      throw ApiError.conflict("You have already reported this ad. Our team will review it.");
    }
    throw e;
  }

  const open = await prisma.report.count({ where: { listingId, status: "OPEN" } });
  let hidden = false;
  if (open >= AUTO_HIDE_THRESHOLD && listing.status === "ACTIVE") {
    await prisma.listing.update({ where: { id: listingId }, data: { status: "PENDING" } });
    hidden = true;
    logger.warn({ listingId, open }, "Listing auto-hidden after multiple reports");
  }
  return { reported: true, hidden };
}

export async function list(status: ReportStatus, page: number, limit: number) {
  const where = { status };
  const [total, rows] = await prisma.$transaction([
    prisma.report.count({ where }),
    prisma.report.findMany({
      where,
      orderBy: { createdAt: status === "OPEN" ? "asc" : "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        reporter: { select: { id: true, name: true } },
        listing: {
          select: { id: true, slug: true, title: true, status: true, owner: { select: { id: true, name: true } } },
        },
      },
    }),
  ]);

  const listingIds = [...new Set(rows.map((r) => r.listingId))];
  const counts = await prisma.report.groupBy({
    by: ["listingId"],
    where: { listingId: { in: listingIds }, status: "OPEN" },
    _count: { _all: true },
  });
  const countByListing = new Map(counts.map((c) => [c.listingId, c._count._all]));

  const items: ReportDTO[] = rows.map((r) => ({
    id: r.id,
    reason: r.reason,
    details: r.details,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    reporter: r.reporter,
    listing: r.listing,
    openReportsForListing: countByListing.get(r.listingId) ?? 0,
  }));
  return { items, meta: paginationMeta(page, limit, total) };
}

/**
 * Resolving one report closes every open report on the same listing
 * (they are usually about the same problem).
 */
export async function resolve(id: string, input: ResolveReportInput) {
  const report = await prisma.report.findUnique({ where: { id }, select: { listingId: true } });
  if (!report) throw ApiError.notFound("Report not found");

  await prisma.$transaction(async (tx) => {
    await tx.report.updateMany({
      where: { listingId: report.listingId, status: "OPEN" },
      data: { status: input.status },
    });
    if (input.rejectListing) {
      // An archived ad is already down, and must stay archived until an admin puts it back.
      await tx.listing.updateMany({
        where: { id: report.listingId, status: { not: "ARCHIVED" } },
        data: { status: "REJECTED", rejectionReason: input.note || "Removed after user reports" },
      });
    }
  });
  return { id, status: input.status, listingRejected: input.rejectListing };
}
