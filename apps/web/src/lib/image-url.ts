/**
 * Delivery URL for a stored photo at a given display width.
 * Cloudinary links get on-the-fly resizing + automatic format/quality (AVIF/WebP per browser),
 * so a 300px card thumbnail doesn't download the full 1600px photo. Other links pass through unchanged.
 */
const CLOUDINARY_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/;

export function imageUrl(url: string | null | undefined, width?: number): string {
  if (!url) return "";
  const m = CLOUDINARY_UPLOAD.exec(url);
  if (!m) return url;
  const transform = ["f_auto", "q_auto", ...(width ? [`c_limit,w_${width}`] : [])].join(",");
  return `${m[1]}${transform}/${m[2]}`;
}
