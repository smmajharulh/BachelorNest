import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "../../config/env.js";
import { shortId } from "../crypto.js";
import type { StorageDriver } from "./types.js";

/** Folder served at /uploads by app.ts (development, or old images from before the cloud). */
export const UPLOAD_ROOT = path.resolve(env.UPLOAD_DIR ?? path.join(process.cwd(), "uploads"));
/** Private files (ID cards). NOT served statically — only through authenticated API routes. */
export const PRIVATE_UPLOAD_ROOT = `${UPLOAD_ROOT}-private`;

// publicId always looks like "<folder>/<file>.webp"; anything else could be a path-traversal attempt.
const SAFE_ID = /^(listings|avatars|id-cards)\/[\w-]+\.webp$/;
const rootFor = (isPrivate?: boolean) => (isPrivate ? PRIVATE_UPLOAD_ROOT : UPLOAD_ROOT);

export const localDriver: StorageDriver = {
  name: "LOCAL",

  async put(image, folder, opts) {
    const root = rootFor(opts?.private);
    await mkdir(path.join(root, folder), { recursive: true });
    const publicId = `${folder}/${Date.now()}-${shortId(10)}.webp`;
    await writeFile(path.join(root, publicId), image.buffer);
    return {
      storage: "LOCAL",
      url: opts?.private ? "" : `${env.PUBLIC_API_URL}/uploads/${publicId}`,
      publicId,
      width: image.width,
      height: image.height,
      bytes: image.bytes,
    };
  },

  async remove(publicId, opts) {
    if (!SAFE_ID.test(publicId)) return;
    await unlink(path.join(rootFor(opts?.private), publicId)).catch((err: NodeJS.ErrnoException) => {
      if (err.code !== "ENOENT") throw err;
    });
  },

  async readPrivate(publicId) {
    if (!SAFE_ID.test(publicId)) throw new Error("Invalid image id");
    return readFile(path.join(PRIVATE_UPLOAD_ROOT, publicId));
  },
};
