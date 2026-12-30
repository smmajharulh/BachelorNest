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

/**
 * Blocks of Bashundhara R/A: [slug suffix, English, Bangla].
 * There is no Block O here: no source we found mentions one.
 */
const BLOCKS: [slug: string, name: string, nameBn: string][] = [
  ["a", "A", "এ"],
  ["b", "B", "বি"],
  ["c", "C", "সি"],
  ["d", "D", "ডি"],
  ["e", "E", "ই"],
  ["f", "F", "এফ"],
  ["g", "G", "জি"],
  ["h", "H", "এইচ"],
  ["i", "I", "আই"],
  ["i-extension", "I Extension", "আই এক্সটেনশন"],
  ["j", "J", "জে"],
  ["k", "K", "কে"],
  ["l", "L", "এল"],
  ["m", "M", "এম"],
  ["n", "N", "এন"],
  ["n-extension", "N Extension", "এন এক্সটেনশন"],
  ["p", "P", "পি"],
  ["p-extension", "P Extension", "পি এক্সটেনশন"],
  ["q", "Q", "কিউ"],
];

const bashundharaBlocks: AreaSeed[] = BLOCKS.map(([slug, name, bn]) => ({
  slug: `bashundhara-block-${slug}`,
  name: `Bashundhara Block ${name}`,
  nameBn: `বসুন্ধরা ব্লক ${bn}`,
  parent: "bashundhara",
  popular: true,
}));

/** Neighbourhoods around Bashundhara R/A where NSU, IUB, AIUB and other students rent. */
const nearbyAreas: AreaSeed[] = [
  { slug: "kuratoli", name: "Kuratoli", nameBn: "কুড়াতলী" },
  { slug: "kuril", name: "Kuril", nameBn: "কুড়িল" },
  { slug: "jagannathpur", name: "Jagannathpur", nameBn: "জগন্নাথপুর" },
  { slug: "joar-sahara", name: "Joar Sahara", nameBn: "জোয়ার সাহারা" },
  { slug: "vatara", name: "Vatara", nameBn: "ভাটারা" },
  { slug: "solmaid", name: "Solmaid", nameBn: "ছোলমাইদ" },
  { slug: "nadda", name: "Nadda", nameBn: "নদ্দা" },
  { slug: "kalachandpur", name: "Kalachandpur", nameBn: "কালাচাঁদপুর" },
  { slug: "notun-bazar", name: "Notun Bazar", nameBn: "নতুন বাজার" },
  { slug: "nurer-chala", name: "Nurer Chala", nameBn: "নূরের চালা" },
  { slug: "khilbarirtek", name: "Khilbarirtek", nameBn: "খিলবাড়ির টেক" },
  { slug: "sayeed-nagar", name: "Sayeed Nagar", nameBn: "সাঈদ নগর" },
  { slug: "khilkhet", name: "Khilkhet", nameBn: "খিলক্ষেত" },
  { slug: "nikunja", name: "Nikunja", nameBn: "নিকুঞ্জ" },
].map((a) => ({ ...a, parent: "near-bashundhara", popular: true }));

/** The site covers Bashundhara R/A and the neighbourhoods around it. Add areas here and re-run the seed to expand. */
export const DHAKA_AREAS: AreaSeed[] = [
  { slug: "bashundhara", name: "Bashundhara R/A", nameBn: "বসুন্ধরা আ/এ" },
  ...bashundharaBlocks,
  { slug: "near-bashundhara", name: "Areas near Bashundhara", nameBn: "বসুন্ধরার আশেপাশের এলাকা" },
  ...nearbyAreas,
];

/** Where ads from removed areas were moved (see apps/api/scripts/bashundhara-only.ts). */
export const DEFAULT_AREA_SLUG = "bashundhara-block-a";

export const POPULAR_AREAS = DHAKA_AREAS.filter((a) => a.popular);
