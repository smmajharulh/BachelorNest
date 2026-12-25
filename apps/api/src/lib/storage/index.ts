import type { ImageStorage } from "../../generated/prisma/enums.js";
import { env } from "../../config/env.js";
import { logger } from "../logger.js";
import { ApiError } from "../../utils/ApiError.js";
import { cloudinaryDriver } from "./cloudinary.js";
import { localDriver } from "./local.js";
import { processImage } from "./process.js";
import type { ImageFolder, PutOptions, StorageDriver, StoredImage } from "./types.js";

export { UPLOAD_ROOT } from "./local.js";
export { pingCloudinary } from "./cloudinary.js";
export type { ImageFolder, StoredImage } from "./types.js";

const drivers: Record<ImageStorage, StorageDriver> = { LOCAL: localDriver, CLOUDINARY: cloudinaryDriver };

/** Driver for NEW uploads. Existing images keep using the driver recorded in their row. */
export const activeDriver: StorageDriver = env.UPLOAD_DRIVER === "cloudinary" ? cloudinaryDriver : localDriver;

export interface UploadInput {
  buffer: Buffer;
  originalName: string;
}

/**
 * Validate + process every file first, then upload (max 3 at a time).
 * All-or-nothing: if any upload fails, the ones that succeeded are deleted again.
 */
export async function uploadImages(
  files: UploadInput[],
  folder: ImageFolder,
  opts: PutOptions & { maxEdge?: number } = {},
): Promise<StoredImage[]> {
  const processed = [];
  for (const f of files) processed.push(await processImage(f.buffer, f.originalName, opts.maxEdge));

  const stored: StoredImage[] = [];
  const CONCURRENCY = 3;
  try {
    for (let i = 0; i < processed.length; i += CONCURRENCY) {
      const batch = processed.slice(i, i + CONCURRENCY);
      const results = await Promise.allSettled(batch.map((img) => activeDriver.put(img, folder, { private: opts.private })));
      for (const r of results) if (r.status === "fulfilled") stored.push(r.value);
      const failed = results.find((r) => r.status === "rejected");
      if (failed) throw failed.reason;
    }
  } catch (err) {
    logger.error({ err, driver: activeDriver.name }, "image upload failed");
    await deleteImages(stored.map((s) => ({ ...s, private: opts.private })));
    throw new ApiError(502, "Couldn't upload your photos right now. Please try again.", "UPLOAD_FAILED");
  }
  return stored;
}

/** Best effort: a file we fail to delete is logged, never blocks the user's action. */
export async function deleteImages(images: (Pick<StoredImage, "storage" | "publicId"> & { private?: boolean })[]) {
  const results = await Promise.allSettled(images.map((img) => drivers[img.storage].remove(img.publicId, { private: img.private })));
  results.forEach((r, i) => {
    if (r.status === "rejected") logger.warn({ err: r.reason, image: images[i] }, "could not delete stored image");
  });
}

/** Bytes of a private image (ID card) from whichever storage holds it. Callers must check access first. */
export function readPrivateImage(img: Pick<StoredImage, "storage" | "publicId">): Promise<Buffer> {
  return drivers[img.storage].readPrivate(img.publicId);
}
