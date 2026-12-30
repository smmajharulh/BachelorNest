import type { LandmarkType } from "./enums.js";

export interface LandmarkSeed {
  slug: string;
  name: string;
  shortName: string;
  type: LandmarkType;
  /** slug of the Area it sits in (must exist in DHAKA_AREAS) */
  area: string;
}

/**
 * Places bachelors commonly want to live near. Listings can be tagged with these,
 * enabling filters like "near BUET".
 */
export const LANDMARKS: LandmarkSeed[] = [
  { slug: "nsu", name: "North South University", shortName: "NSU", type: "UNIVERSITY", area: "bashundhara" },
  { slug: "iub", name: "Independent University, Bangladesh", shortName: "IUB", type: "UNIVERSITY", area: "bashundhara" },
  { slug: "aiub", name: "American International University-Bangladesh", shortName: "AIUB", type: "UNIVERSITY", area: "kuratoli" },
];
