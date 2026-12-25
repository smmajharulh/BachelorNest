/**
 * One-off: move photos uploaded before Cloudinary (storage = LOCAL) to Cloudinary
 * and point their database rows at the new links.
 *   npm run images:to-cloud -w @bachelornest/api                 ← dry run, shows what would move
 *   npm run images:to-cloud -w @bachelornest/api -- --apply      ← move them
 *   npm run images:to-cloud -w @bachelornest/api -- --apply --delete-local
 * Safe to re-run: each image is moved once; a failure leaves that row untouched.
 */
import "dotenv/config";
import { readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { createPrismaClient } from "../src/config/db.js";
import { cloudinaryDriver, pingCloudinary } from "../src/lib/storage/cloudinary.js";
import { UPLOAD_ROOT } from "../src/lib/storage/local.js";
import { processImage } from "../src/lib/storage/process.js";

const apply = process.argv.includes("--apply");
const deleteLocal = process.argv.includes("--delete-local");
const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");

await pingCloudinary();
const rows = await prisma.listingImage.findMany({ where: { storage: "LOCAL" }, orderBy: { createdAt: "asc" } });
console.log(`${rows.length} local image(s) found${apply ? "" : " — dry run, add --apply to move them"}`);

let moved = 0;
let failed = 0;
for (const row of rows) {
  const file = path.join(UPLOAD_ROOT, row.publicId);
  if (!apply) {
    console.log(`  would move ${row.publicId}`);
    continue;
  }
  try {
    const image = await processImage(await readFile(file), row.publicId);
    const folder = row.publicId.split("/")[0] === "avatars" ? "avatars" : "listings";
    const stored = await cloudinaryDriver.put(image, folder);
    await prisma.listingImage.update({
      where: { id: row.id },
      data: { url: stored.url, publicId: stored.publicId, storage: "CLOUDINARY", width: stored.width, height: stored.height, bytes: stored.bytes },
    });
    if (deleteLocal) await unlink(file).catch(() => {});
    moved++;
    console.log(`  ✔ ${row.publicId} → ${stored.url}`);
  } catch (err) {
    failed++;
    console.error(`  ✖ ${row.publicId}: ${(err as Error).message}`);
  }
}
if (apply) console.log(`Done: ${moved} moved, ${failed} failed.`);
await prisma.$disconnect();
process.exit(failed ? 1 : 0);
