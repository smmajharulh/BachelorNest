import { LIMITS, isStaff } from "@bachelornest/shared";
import { prisma } from "../../config/db.js";
import { deleteImages, uploadImages } from "../../lib/storage/index.js";
import type { AuthUser } from "../../middleware/auth.js";
import { ApiError } from "../../utils/ApiError.js";

async function loadOwned(listingId: string, user: AuthUser) {
  const l = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { ownerId: true, _count: { select: { images: true } } },
  });
  if (!l) throw ApiError.notFound("Listing not found");
  if (l.ownerId !== user.id && !isStaff(user.role)) throw ApiError.forbidden();
  return l;
}

export async function addImages(listingId: string, user: AuthUser, files: Express.Multer.File[]) {
  if (!files.length) throw ApiError.badRequest("No images uploaded");
  const l = await loadOwned(listingId, user);

  if (l._count.images + files.length > LIMITS.MAX_IMAGES_PER_LISTING) {
    throw ApiError.badRequest(`A listing can have at most ${LIMITS.MAX_IMAGES_PER_LISTING} photos`);
  }

  // Upload to the storage provider first; the database only gets the links.
  const stored = await uploadImages(
    files.map((f) => ({ buffer: f.buffer, originalName: f.originalname })),
    "listings",
  );
  try {
    await prisma.listingImage.createMany({
      data: stored.map((s, i) => ({
        listingId,
        url: s.url,
        publicId: s.publicId,
        storage: s.storage,
        width: s.width,
        height: s.height,
        bytes: s.bytes,
        sortOrder: l._count.images + i,
      })),
    });
  } catch (err) {
    await deleteImages(stored); // don't leave orphan files in the cloud
    throw err;
  }

  return prisma.listingImage.findMany({
    where: { listingId },
    orderBy: { sortOrder: "asc" },
    select: { id: true, url: true, sortOrder: true },
  });
}

export async function removeImage(listingId: string, imageId: string, user: AuthUser) {
  await loadOwned(listingId, user);
  const img = await prisma.listingImage.findFirst({ where: { id: imageId, listingId } });
  if (!img) throw ApiError.notFound("Image not found");
  await prisma.listingImage.delete({ where: { id: imageId } });
  await deleteImages([img]);
}

/** Set photo order; the first id becomes the cover photo. */
export async function reorderImages(listingId: string, user: AuthUser, ids: string[]) {
  await loadOwned(listingId, user);
  await prisma.$transaction(
    ids.map((id, i) => prisma.listingImage.updateMany({ where: { id, listingId }, data: { sortOrder: i } })),
  );
}
