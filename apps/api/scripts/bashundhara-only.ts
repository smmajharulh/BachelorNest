/**
 * One-off: shrink the site to the areas in DHAKA_AREAS (Bashundhara R/A and around it).
 *   1. run the seed first so the new areas exist:  npm run db:seed -w @bachelornest/api
 *   2. npm run bashundhara-only -w @bachelornest/api
 *
 * Ads in removed areas are moved to DEFAULT_AREA_SLUG (Block A) — fix their block in /admin or edit.
 * Landmarks no longer in LANDMARKS are deleted (their ad tags go with them).
 * Areas no longer in DHAKA_AREAS are deleted. Safe to run again.
 */
import "dotenv/config";
import { DEFAULT_AREA_SLUG, DHAKA_AREAS, LANDMARKS } from "@bachelornest/shared";
import { createPrismaClient } from "../src/config/db.js";

const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");

const keepAreaSlugs = DHAKA_AREAS.map((a) => a.slug);
const keepLandmarkSlugs = LANDMARKS.map((l) => l.slug);

const target = await prisma.area.findUnique({ where: { slug: DEFAULT_AREA_SLUG }, select: { id: true, name: true } });
if (!target) {
  console.error(`Area "${DEFAULT_AREA_SLUG}" not found — run the seed first: npm run db:seed -w @bachelornest/api`);
  process.exit(1);
}

const result = await prisma.$transaction(async (tx) => {
  const oldAreas = await tx.area.findMany({ where: { slug: { notIn: keepAreaSlugs } }, select: { id: true } });
  const oldAreaIds = oldAreas.map((a) => a.id);

  const moved = await tx.listing.updateMany({ where: { areaId: { in: oldAreaIds } }, data: { areaId: target.id } });

  const oldLandmarks = await tx.landmark.findMany({
    where: { OR: [{ slug: { notIn: keepLandmarkSlugs } }, { areaId: { in: oldAreaIds } }] },
    select: { id: true },
  });
  const oldLandmarkIds = oldLandmarks.map((l) => l.id);
  const untagged = await tx.listingLandmark.deleteMany({ where: { landmarkId: { in: oldLandmarkIds } } });
  const landmarks = await tx.landmark.deleteMany({ where: { id: { in: oldLandmarkIds } } });

  // Children before parents (parentId references another area).
  const children = await tx.area.deleteMany({ where: { id: { in: oldAreaIds }, parentId: { not: null } } });
  const parents = await tx.area.deleteMany({ where: { id: { in: oldAreaIds } } });

  return { moved: moved.count, untagged: untagged.count, landmarks: landmarks.count, areas: children.count + parents.count };
});

console.log(`✔ Moved ${result.moved} ad(s) to ${target.name}`);
console.log(`✔ Removed ${result.landmarks} landmark(s) (${result.untagged} ad tag(s))`);
console.log(`✔ Removed ${result.areas} area(s)`);
console.log(`  Areas left: ${await prisma.area.count()}, landmarks left: ${await prisma.landmark.count()}`);
await prisma.$disconnect();
