/**
 * Dhaka areas used for seeding the `Area` table and for static UI (e.g. home page).
 * `parent` refers to the slug of the parent area (one level of nesting).
 * Add more areas here and re-run the seed — it upserts by slug.
 */
export interface AreaSeed {
  slug: string;
  name: string;
  nameBn: string;
  parent?: string;
  popular?: boolean;
}

/** Bangla names of the block letters, e.g. "ব্লক সি". */
const BLOCK_LETTERS_BN: Record<string, string> = {
  A: "এ", B: "বি", C: "সি", D: "ডি", E: "ই", F: "এফ", G: "জি",
  H: "এইচ", I: "আই", J: "জে", K: "কে", L: "এল", M: "এম", N: "এন",
};

/** Bashundhara R/A, Blocks A–N. Every block shows on the home page. */
const bashundharaBlocks: AreaSeed[] = Object.entries(BLOCK_LETTERS_BN).map(([letter, bn]) => ({
  slug: `bashundhara-block-${letter.toLowerCase()}`,
  name: `Bashundhara Block ${letter}`,
  nameBn: `বসুন্ধরা ব্লক ${bn}`,
  parent: "bashundhara",
  popular: true,
}));

/** The site currently covers Bashundhara R/A only. Add areas here and re-run the seed to expand. */
export const DHAKA_AREAS: AreaSeed[] = [
  { slug: "bashundhara", name: "Bashundhara R/A", nameBn: "বসুন্ধরা আ/এ" },
  ...bashundharaBlocks,
];

/** Where ads from removed areas were moved (see apps/api/scripts/bashundhara-only.ts). */
export const DEFAULT_AREA_SLUG = "bashundhara-block-a";

export const POPULAR_AREAS = DHAKA_AREAS.filter((a) => a.popular);
