import sharp from "sharp";
import { ApiError } from "../../utils/ApiError.js";
import type { ProcessedImage } from "./types.js";

/** Formats we accept, checked from the file's actual bytes, never from its name or mimetype. */
const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp", "gif", "avif", "heif", "tiff"]);
/** Refuse "decompression bombs": tiny files that expand to huge images in memory. */
const MAX_INPUT_PIXELS = 50_000_000;
const MAX_EDGE = 1600;

/**
 * Turns any uploaded photo into a web-ready WebP:
 * real-format check, EXIF rotation, max 1600px, metadata stripped (removes GPS from phone photos).
 * Runs before upload so private data never leaves our server and cloud storage stays small.
 */
export async function processImage(input: Buffer, fileName = "image", maxEdge = MAX_EDGE): Promise<ProcessedImage> {
  const invalid = () => ApiError.badRequest(`"${fileName}" is not a supported image. Use JPG, PNG, WebP, GIF, AVIF or HEIC.`);

  let format: string | undefined;
  try {
    ({ format } = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).metadata());
  } catch {
    throw invalid();
  }
  // SVG is excluded on purpose: it can carry scripts.
  if (!format || !ACCEPTED_FORMATS.has(format)) throw invalid();

  try {
    const { data, info } = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, animated: false })
      .rotate() // apply EXIF orientation before metadata is dropped
      .resize({ width: maxEdge, height: maxEdge, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
    return { buffer: data, format: "webp", width: info.width, height: info.height, bytes: info.size };
  } catch {
    // e.g. iPhone HEIC files whose codec this server can't decode
    throw invalid();
  }
}
