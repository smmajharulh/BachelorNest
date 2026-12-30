import type {
  CreateSupportRequestInput,
  MySupportRequestDTO,
  ReportStatus,
  ResolveSupportRequestInput,
  SupportRequestDTO,
  SupportType,
} from "@bachelornest/shared";
import { prisma } from "../../config/db.js";
import { Prisma } from "../../generated/prisma/client.js";
import type { AuthUser } from "../../middleware/auth.js";
import { ApiError } from "../../utils/ApiError.js";
import { paginationMeta } from "../../utils/response.js";

export async function create(userId: string, input: CreateSupportRequestInput) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { phone: true, isBanned: true } });
  if (!user) throw ApiError.unauthorized();

  if (input.type === "PHONE_CHANGE") {
    if (user.isBanned) throw ApiError.forbidden("Your account is suspended.");
    if (input.newPhone === user.phone) {
      throw ApiError.badRequest("This is already your number.", { newPhone: ["This is already your number"] });
    }
    const open = await prisma.supportRequest.count({ where: { userId, type: "PHONE_CHANGE", status: "OPEN" } });
    if (open > 0) throw ApiError.conflict("You already have a number change request waiting for review.");
  }

  return prisma.supportRequest.create({
    data: {
      userId,
      type: input.type,
      message: input.message || null,
      ...(input.type === "PHONE_CHANGE" ? { oldPhone: user.phone, newPhone: input.newPhone } : {}),
    },
    select: { id: true, status: true },
  });
}

/** The user's own latest requests, so they can see what happened to them. */
export async function listMine(userId: string): Promise<MySupportRequestDTO[]> {
  const rows = await prisma.supportRequest.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: { id: true, type: true, message: true, newPhone: true, status: true, createdAt: true },
  });
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}

/** Callers decide the type: admin routes only ever pass PROBLEM, super admin routes PHONE_CHANGE. */
export async function list(type: SupportType, status: ReportStatus, page: number, limit: number) {
  const where = { type, status };
  const [total, rows] = await prisma.$transaction([
    prisma.supportRequest.count({ where }),
    prisma.supportRequest.findMany({
      where,
      orderBy: { createdAt: status === "OPEN" ? "asc" : "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { user: { select: { id: true, name: true, phone: true, role: true } } },
    }),
  ]);
  const items: SupportRequestDTO[] = rows.map((r) => ({
    id: r.id,
    type: r.type,
    message: r.message,
    oldPhone: r.oldPhone,
    newPhone: r.newPhone,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    user: r.user,
  }));
  return { items, meta: paginationMeta(page, limit, total) };
}

/** Closes an open request of the given type. A resolved PHONE_CHANGE also updates the user's number. */
export async function resolve(actor: AuthUser, type: SupportType, id: string, input: ResolveSupportRequestInput) {
  const request = await prisma.supportRequest.findFirst({ where: { id, type } });
  if (!request) throw ApiError.notFound("Request not found");

  try {
    await prisma.$transaction(async (tx) => {
      const { count } = await tx.supportRequest.updateMany({
        where: { id, status: "OPEN" },
        data: { status: input.status, reviewedById: actor.id, reviewedAt: new Date() },
      });
      if (count === 0) throw ApiError.conflict("This request was already handled.");
      if (type === "PHONE_CHANGE" && input.status === "RESOLVED" && request.newPhone) {
        await tx.user.update({ where: { id: request.userId }, data: { phone: request.newPhone } });
      }
    });
  } catch (e) {
    // The number is unique per account; the transaction rolls back and the request stays open.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      throw ApiError.conflict("This mobile number is already used by another account");
    }
    throw e;
  }
  return { id, status: input.status };
}
