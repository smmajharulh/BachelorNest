import { isStaff, type AdminUpdateProfileInput, type UpdateProfileInput } from "@bachelornest/shared";
import { prisma } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";
import { deleteImages, readPrivateImage, uploadImages } from "../../lib/storage/index.js";

/** Fields that are safe to send to the user themselves. */
export const publicUserSelect = {
  id: true,
  name: true,
  phone: true,
  email: true,
  role: true,
  avatarUrl: true,
  bio: true,
  isPhoneVerified: true,
  isVerifiedOwner: true,
  isBanned: true,
  createdAt: true,
  contactPassUntil: true,
  gender: true,
  university: true,
  address: true,
  emergencyContactName: true,
  emergencyContactPhone: true,
  emergencyContactRelation: true,
  occupation: true,
  idCardUploadedAt: true,
} as const;

export function getPublicUser(id: string) {
  return prisma.user.findUnique({ where: { id }, select: publicUserSelect });
}

export function updateProfile(id: string, input: UpdateProfileInput) {
  return applyProfileUpdate(id, input);
}

/**
 * Saves profile fields for a user — used by the user themselves and by admins (who may also change the phone).
 * undefined = leave unchanged, "" = clear.
 */
export async function applyProfileUpdate(id: string, input: AdminUpdateProfileInput) {
  const current = await prisma.user.findUniqueOrThrow({ where: { id }, select: { role: true, phone: true } });
  const email = input.email === "" ? null : input.email;
  const phone = input.phone ?? current.phone;

  if (input.emergencyContactPhone && input.emergencyContactPhone === phone) {
    throw ApiError.badRequest("The emergency contact needs a different number from the account's own", {
      emergencyContactPhone: ["Use someone else's number"],
    });
  }
  if (email) {
    const taken = await prisma.user.findFirst({ where: { email, NOT: { id } }, select: { id: true } });
    if (taken) throw ApiError.conflict("This email is already used by another account");
  }
  if (input.phone && input.phone !== current.phone) {
    const taken = await prisma.user.findFirst({ where: { phone: input.phone, NOT: { id } }, select: { id: true } });
    if (taken) throw ApiError.conflict("This mobile number is already used by another account");
  }
  const opt = <T extends string>(v: T | "" | undefined) => (v === undefined ? undefined : v === "" ? null : v);

  return prisma.user.update({
    where: { id },
    data: {
      name: input.name,
      bio: input.bio,
      ...(email !== undefined ? { email } : {}),
      ...(input.phone ? { phone: input.phone } : {}),
      gender: opt(input.gender),
      occupation: opt(input.occupation),
      university: opt(input.university),
      address: opt(input.address),
      emergencyContactName: opt(input.emergencyContactName),
      emergencyContactPhone: opt(input.emergencyContactPhone),
      emergencyContactRelation: opt(input.emergencyContactRelation),
      // Tenant ⇄ landlord only; staff roles are managed by the super admin.
      ...(input.role && !isStaff(current.role) ? { role: input.role } : {}),
    },
    select: publicUserSelect,
  });
}

/** Public landlord profile + their active listings. */
export async function getOwnerProfile(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, avatarUrl: true, bio: true, isVerifiedOwner: true, createdAt: true },
  });
  if (!user) throw ApiError.notFound("User not found");
  return user;
}

// ───────────────────────── Profile photo & ID card

type UploadedFile = { buffer: Buffer; originalname: string };

/** Optional profile photo (public). Replaces any earlier uploaded photo; a Google photo is simply overridden. */
export async function setAvatar(id: string, file: UploadedFile) {
  const before = await prisma.user.findUniqueOrThrow({ where: { id }, select: { avatarPublicId: true, avatarStorage: true } });
  const [img] = await uploadImages([{ buffer: file.buffer, originalName: file.originalname }], "avatars", { maxEdge: 512 });
  const user = await prisma.user.update({
    where: { id },
    data: { avatarUrl: img!.url, avatarPublicId: img!.publicId, avatarStorage: img!.storage },
    select: publicUserSelect,
  });
  if (before.avatarPublicId && before.avatarStorage) await deleteImages([{ storage: before.avatarStorage, publicId: before.avatarPublicId }]);
  return user;
}

export async function removeAvatar(id: string) {
  const before = await prisma.user.findUniqueOrThrow({ where: { id }, select: { avatarPublicId: true, avatarStorage: true } });
  const user = await prisma.user.update({
    where: { id },
    data: { avatarUrl: null, avatarPublicId: null, avatarStorage: null },
    select: publicUserSelect,
  });
  if (before.avatarPublicId && before.avatarStorage) await deleteImages([{ storage: before.avatarStorage, publicId: before.avatarPublicId }]);
  return user;
}

/**
 * University / job ID card photo. Stored PRIVATELY (no public link); larger size so the text stays readable.
 * Replacing it deletes the old file.
 */
export async function setIdCard(id: string, file: UploadedFile) {
  const before = await prisma.user.findUniqueOrThrow({ where: { id }, select: { idCardPublicId: true, idCardStorage: true } });
  const [img] = await uploadImages([{ buffer: file.buffer, originalName: file.originalname }], "id-cards", { private: true, maxEdge: 2000 });
  const user = await prisma.user.update({
    where: { id },
    data: { idCardPublicId: img!.publicId, idCardStorage: img!.storage, idCardUploadedAt: new Date() },
    select: publicUserSelect,
  });
  if (before.idCardPublicId && before.idCardStorage) {
    await deleteImages([{ storage: before.idCardStorage, publicId: before.idCardPublicId, private: true }]);
  }
  return user;
}

/** ID card bytes. Callers decide who may see it (the user themselves, or staff). */
export async function readIdCard(id: string) {
  const u = await prisma.user.findUnique({ where: { id }, select: { idCardPublicId: true, idCardStorage: true } });
  if (!u?.idCardPublicId || !u.idCardStorage) throw ApiError.notFound("No ID card uploaded");
  return readPrivateImage({ storage: u.idCardStorage, publicId: u.idCardPublicId });
}

/** Admins can remove a fake or unreadable ID card; the tenant then has to upload a new one. */
export async function removeIdCard(id: string) {
  const before = await prisma.user.findUniqueOrThrow({ where: { id }, select: { idCardPublicId: true, idCardStorage: true } });
  const user = await prisma.user.update({
    where: { id },
    data: { idCardPublicId: null, idCardStorage: null, idCardUploadedAt: null },
    select: publicUserSelect,
  });
  if (before.idCardPublicId && before.idCardStorage) {
    await deleteImages([{ storage: before.idCardStorage, publicId: before.idCardPublicId, private: true }]);
  }
  return user;
}
