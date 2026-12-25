/**
 * Seeds reference data: Dhaka areas, amenities and landmarks.
 * Safe to run many times — everything is upserted by slug.
 *   npm run db:seed
 */
import "dotenv/config";
import { AMENITIES, DHAKA_AREAS, LANDMARKS } from "@bachelornest/shared";
import { createPrismaClient } from "../src/config/db.js";

const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");

async function seedAreas() {
  const idBySlug = new Map<string, number>();

  // Parents first, then children (so parentId can be resolved).
  const ordered = [...DHAKA_AREAS.filter((a) => !a.parent), ...DHAKA_AREAS.filter((a) => a.parent)];

  for (const [i, a] of ordered.entries()) {
    const parentId = a.parent ? idBySlug.get(a.parent) : null;
    if (a.parent && parentId === undefined) throw new Error(`Unknown parent area "${a.parent}"`);

    const data = {
      name: a.name,
      nameBn: a.nameBn,
      parentId: parentId ?? null,
      isPopular: a.popular ?? false,
      sortOrder: i,
    };
    const row = await prisma.area.upsert({
      where: { slug: a.slug },
      update: data,
      create: { slug: a.slug, ...data },
    });
    idBySlug.set(a.slug, row.id);
  }
  console.log(`✔ ${ordered.length} areas`);
  return idBySlug;
}

async function seedAmenities() {
  for (const a of AMENITIES) {
    const { slug, ...data } = a;
    await prisma.amenity.upsert({ where: { slug }, update: data, create: a });
  }
  console.log(`✔ ${AMENITIES.length} amenities`);
}

async function seedLandmarks(areaIds: Map<string, number>) {
  for (const l of LANDMARKS) {
    const areaId = areaIds.get(l.area);
    if (!areaId) throw new Error(`Landmark "${l.slug}" points to unknown area "${l.area}"`);
    const data = { name: l.name, shortName: l.shortName, type: l.type, areaId };
    await prisma.landmark.upsert({ where: { slug: l.slug }, update: data, create: { slug: l.slug, ...data } });
  }
  console.log(`✔ ${LANDMARKS.length} landmarks`);
}

async function main() {
  const areaIds = await seedAreas();
  await seedAmenities();
  await seedLandmarks(areaIds);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
