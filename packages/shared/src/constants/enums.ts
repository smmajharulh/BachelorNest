/**
 * These values MUST match the enums in apps/api/prisma/schema.prisma.
 * They are kept here so the web app can use them without depending on Prisma.
 */

export const ROLES = ["TENANT", "LANDLORD", "ADMIN", "SUPER_ADMIN"] as const;
export type Role = (typeof ROLES)[number];

/** Admins and the super admin: moderation, payment checks, free posting and contact access. */
export const isStaff = (role: Role) => role === "ADMIN" || role === "SUPER_ADMIN";

/** Only landlords (and staff) post ads. Tenants — students and job holders looking for a place — only search. */
export const canPostAds = (role: Role) => role === "LANDLORD" || isStaff(role);

export const LISTING_TYPES = ["SEAT", "ROOM", "FLAT"] as const;
export type ListingType = (typeof LISTING_TYPES)[number];

export const GENDER_PREFS = ["MALE", "FEMALE", "ANY"] as const;
export type GenderPref = (typeof GENDER_PREFS)[number];

/** A person's own gender (tenant profile). Not the same as GENDER_PREFS, which is who an ad accepts. */
export const GENDERS = ["MALE", "FEMALE", "OTHER"] as const;
export type Gender = (typeof GENDERS)[number];

/** What a tenant does — students upload a university ID card, job holders a job ID card. */
export const OCCUPATIONS = ["STUDENT", "JOB_HOLDER"] as const;
export type Occupation = (typeof OCCUPATIONS)[number];

export const OCCUPATION_LABELS: Record<Occupation, { en: string; bn: string; idCard: { en: string; bn: string } }> = {
  STUDENT: { en: "Student", bn: "ছাত্র/ছাত্রী", idCard: { en: "University ID card", bn: "বিশ্ববিদ্যালয়ের আইডি কার্ড" } },
  JOB_HOLDER: { en: "Job holder", bn: "চাকরিজীবী", idCard: { en: "Job ID card", bn: "অফিসের আইডি কার্ড" } },
};

export const GENDER_LABELS: Record<Gender, { en: string; bn: string }> = {
  MALE: { en: "Male", bn: "ছেলে" },
  FEMALE: { en: "Female", bn: "মেয়ে" },
  OTHER: { en: "Other / prefer not to say", bn: "অন্যান্য / বলতে চাই না" },
};

/**
 * Gender rule for ad details: a "Male only" / "Female only" ad shows its contact details,
 * address and messaging only to people of that gender, and a mismatched account can't open it at all. "Anyone" ads are open to all.
 *   null = allowed · "NEEDS_GENDER" = set your gender first · "MISMATCH" = not for you
 */
export type GenderGate = "NEEDS_GENDER" | "MISMATCH" | null;
export function genderGate(adPref: GenderPref, viewerGender: Gender | null | undefined): GenderGate {
  if (adPref === "ANY") return null;
  if (!viewerGender) return "NEEDS_GENDER";
  return viewerGender === adPref ? null : "MISMATCH";
}

export const TENANT_PREFS = ["STUDENT", "JOB_HOLDER", "ANY"] as const;
export type TenantPref = (typeof TENANT_PREFS)[number];

export const LISTING_STATUSES = [
  "DRAFT",
  "AWAITING_PAYMENT",
  "PENDING",
  "ACTIVE",
  "RENTED",
  "EXPIRED",
  "REJECTED",
  "ARCHIVED",
] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

export const LANDMARK_TYPES = ["UNIVERSITY", "COLLEGE", "OFFICE_HUB", "HOSPITAL"] as const;
export type LandmarkType = (typeof LANDMARK_TYPES)[number];

export const REPORT_REASONS = [
  "FAKE",
  "ALREADY_RENTED",
  "SCAM",
  "WRONG_INFO",
  "OFFENSIVE",
  "OTHER",
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const PAYMENT_PURPOSES = ["AD_POST", "CONTACT_PASS"] as const;
export type PaymentPurpose = (typeof PAYMENT_PURPOSES)[number];

export const PAYMENT_METHODS = ["BKASH", "NAGAD"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** SUCCESS = approved by staff, FAILED = rejected. */
export const PAYMENT_STATUSES = ["PENDING", "SUCCESS", "FAILED", "REFUNDED"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** Human-readable labels (English / Bangla) for UI. */
export const LISTING_TYPE_LABELS: Record<ListingType, { en: string; bn: string }> = {
  SEAT: { en: "Seat", bn: "সিট" },
  ROOM: { en: "Room", bn: "রুম" },
  FLAT: { en: "Flat", bn: "ফ্ল্যাট" },
};

export const GENDER_PREF_LABELS: Record<GenderPref, { en: string; bn: string }> = {
  MALE: { en: "Male only", bn: "শুধু ছেলে" },
  FEMALE: { en: "Female only", bn: "শুধু মেয়ে" },
  ANY: { en: "Anyone", bn: "যে কেউ" },
};

export const TENANT_PREF_LABELS: Record<TenantPref, { en: string; bn: string }> = {
  STUDENT: { en: "Students", bn: "ছাত্র/ছাত্রী" },
  JOB_HOLDER: { en: "Job holders", bn: "চাকরিজীবী" },
  ANY: { en: "Anyone", bn: "যে কেউ" },
};

/** Business rules shared by client + server. */
export const LIMITS = {
  MAX_IMAGES_PER_LISTING: 10,
  MAX_IMAGE_SIZE_MB: 5,
  LISTING_EXPIRY_DAYS: 30,
  MIN_RENT: 500,
  MAX_RENT: 500_000,
  PAGE_SIZE: 12,
} as const;
