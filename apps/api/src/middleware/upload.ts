import multer from "multer";
import { LIMITS } from "@bachelornest/shared";
import { ApiError } from "../utils/ApiError.js";

/**
 * Keeps files in memory (max 10 × 5 MB); lib/storage checks the real format from the bytes,
 * processes them and sends them to the storage provider. This filter only rejects obvious non-images early.
 */
export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: LIMITS.MAX_IMAGE_SIZE_MB * 1024 * 1024, files: LIMITS.MAX_IMAGES_PER_LISTING },
  fileFilter: (_req, file, cb) => {
    const looksLikeImage = file.mimetype.startsWith("image/") || /\.(heic|heif|avif)$/i.test(file.originalname);
    if (looksLikeImage && file.mimetype !== "image/svg+xml") cb(null, true);
    else cb(ApiError.badRequest("Only photos are allowed (JPG, PNG, WebP, GIF, AVIF or HEIC)"));
  },
});
