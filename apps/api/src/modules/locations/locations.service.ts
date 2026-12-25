import type { AreaDTO } from "@bachelornest/shared";
import { prisma } from "../../config/db.js";

export async function getAreaTree(): Promise<AreaDTO[]> {
  const areas = await prisma.area.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });

  const byParent = new Map<number | null, AreaDTO[]>();
  for (const a of areas) {
    const dto: AreaDTO = { id: a.id, slug: a.slug, name: a.name, nameBn: a.nameBn, parentId: a.parentId };
    const list = byParent.get(a.parentId) ?? [];
    list.push(dto);
    byParent.set(a.parentId, list);
  }

  const roots = byParent.get(null) ?? [];
  for (const root of roots) root.children = byParent.get(root.id) ?? [];
  return roots;
}

export function getAmenities() {
  return prisma.amenity.findMany({ orderBy: { id: "asc" } });
}

export function getLandmarks() {
  return prisma.landmark.findMany({ orderBy: { shortName: "asc" } });
}
