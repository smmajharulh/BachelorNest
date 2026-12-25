import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { env } from "../../config/env.js";
import { shortId } from "../crypto.js";
import type { StorageDriver } from "./types.js";

let configured = false;
function client() {
  if (!configured) {
    cloudinary.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    configured = true;
  }
  return cloudinary;
}

const UPLOAD_TIMEOUT_MS = 60_000;

export const cloudinaryDriver: StorageDriver = {
  name: "CLOUDINARY",

  put(image, folder, opts) {
    return new Promise((resolve, reject) => {
      const stream = client().uploader.upload_stream(
        {
          resource_type: "image",
          // "authenticated" files have no public delivery URL; we fetch them with a short-lived signed link.
          type: opts?.private ? "authenticated" : "upload",
          folder: `${env.CLOUDINARY_FOLDER}/${folder}`,
          public_id: `${Date.now()}-${shortId(10)}`,
          overwrite: false,
          tags: ["bachelornest", folder],
          timeout: UPLOAD_TIMEOUT_MS,
        },
        (err, res?: UploadApiResponse) => {
          if (err || !res) return reject(new Error(`Cloudinary upload failed: ${err?.message ?? "no response"}`));
          resolve({
            storage: "CLOUDINARY",
            url: opts?.private ? "" : res.secure_url,
            publicId: res.public_id,
            width: res.width,
            height: res.height,
            bytes: res.bytes,
          });
        },
      );
      stream.end(image.buffer);
    });
  },

  readPrivate: (publicId) => readPrivate(publicId),

  async remove(publicId, opts) {
    const res = (await client().uploader.destroy(publicId, {
      resource_type: "image",
      type: opts?.private ? "authenticated" : "upload",
      invalidate: true,
    })) as { result?: string };
    // "not found" means it's already gone — that's fine.
    if (res.result !== "ok" && res.result !== "not found") {
      throw new Error(`Cloudinary delete failed for ${publicId}: ${res.result ?? "unknown"}`);
    }
  },
};

/** Bytes of a private (authenticated) image, through a signed download link valid for one minute. */
async function readPrivate(publicId: string): Promise<Buffer> {
  const url = client().utils.private_download_url(publicId, "webp", {
    resource_type: "image",
    type: "authenticated",
    expires_at: Math.floor(Date.now() / 1000) + 60,
  });
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`Cloudinary private download failed (${res.status})`);
  return Buffer.from(await res.arrayBuffer());
}

/** Startup check: are the keys valid? */
export async function pingCloudinary() {
  await client().api.ping();
}
