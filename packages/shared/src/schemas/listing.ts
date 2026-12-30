import { z } from "zod";
import { GENDER_PREFS, LIMITS, LISTING_TYPES, TENANT_PREFS } from "../constants/enums.js";
import { bdPhoneSchema, paginationSchema } from "./common.js";

const rent = z.coerce.number().int().min(LIMITS.MIN_RENT).max(LIMITS.MAX_RENT);
const queryBool = z.enum(["true", "false", "1", "0"]).transform((v) => v === "true" || v === "1");
const emptyToUndefined = (v: unknown) => (v === "" || v === null ? undefined : v);

/** Query params for GET /listings */
export const listingSearchSchema = paginationSchema.extend({
  area: z.string().optional(), // area slug (includes child areas)
  near: z.string().optional(), // landmark slug
  type: z.preprocess(emptyToUndefined, z.enum(LISTING_TYPES).optional()),
  gender: z.preprocess(emptyToUndefined, z.enum(GENDER_PREFS).optional()),
  tenant: z.preprocess(emptyToUndefined, z.enum(TENANT_PREFS).optional()),
  minRent: z.preprocess(emptyToUndefined, rent.optional()),
  maxRent: z.preprocess(emptyToUndefined, rent.optional()),
  meal: z.preprocess(emptyToUndefined, queryBool.optional()),
  amenities: z
    .union([z.string(), z.array(z.string())])
    .transform((v) => (Array.isArray(v) ? v : v.split(",")).filter(Boolean))
    .optional(),
  q: z.string().trim().max(100).optional(),
  sort: z.preprocess(emptyToUndefined, z.enum(["newest", "price_asc", "price_desc"]).default("newest")),
});
export type ListingSearchQuery = z.infer<typeof listingSearchSchema>;

const optionalInt = (min: number, max: number) =>
  z.preprocess(emptyToUndefined, z.coerce.number().int().min(min).max(max).optional());

/** Fields of the landlord "post an ad" form. */
export const listingFieldsSchema = z.object({
  title: z.string().trim().min(10, "Title must be at least 10 characters").max(120),
  description: z.string().trim().min(30, "Describe the place in at least 30 characters").max(5000),
  type: z.enum(LISTING_TYPES),
  rent,
  deposit: optionalInt(0, 10_000_000),
  serviceCharge: optionalInt(0, 1_000_000),
  utilitiesIncluded: z.boolean().default(false),
  areaId: z.coerce.number().int().positive("Choose an area"),
  addressLine: z.string().trim().min(5, "Add road/house details").max(255),
  lat: z.preprocess(emptyToUndefined, z.coerce.number().min(23.6).max(24.0).optional()), // Dhaka bbox
  lng: z.preprocess(emptyToUndefined, z.coerce.number().min(90.2).max(90.6).optional()),
  genderPref: z.enum(GENDER_PREFS).default("ANY"),
  tenantPref: z.enum(TENANT_PREFS).default("ANY"),
  totalSeats: optionalInt(1, 20),
  availableSeats: optionalInt(0, 20),
  bedrooms: optionalInt(0, 10),
  bathrooms: optionalInt(0, 10),
  floor: optionalInt(0, 50),
  availableFrom: z.coerce.date(),
  mealSystem: z.boolean().default(false),
  amenityIds: z.array(z.number().int().positive()).default([]),
  landmarkIds: z.array(z.number().int().positive()).default([]),
});

/**
 * Admin only: post an ad for a landlord who isn't on the site yet (launch seeding).
 * The ad is owned by that phone number's account (created if needed), so tenants
 * call the landlord, and the landlord can later log in with that number to manage it.
 */
export const onBehalfSchema = z.object({
  ownerPhone: bdPhoneSchema,
  ownerName: z.string().trim().min(2).max(100),
});
export type OnBehalfInput = z.infer<typeof onBehalfSchema>;

export const createListingSchema = listingFieldsSchema.extend({ onBehalf: onBehalfSchema.optional() }).refine(
  (d) => d.type !== "SEAT" || d.availableSeats !== undefined,
  { message: "Seat listings must say how many seats are available", path: ["availableSeats"] },
);
export type CreateListingInput = z.infer<typeof createListingSchema>;

/** "Save as draft": nothing is required yet. Publishing the draft checks it with createListingSchema. */
export const draftListingSchema = listingFieldsSchema.extend({
  type: z.enum(LISTING_TYPES).default("SEAT"),
  title: z.string().trim().max(120).default(""),
  description: z.string().trim().max(5000).default(""),
  rent: optionalInt(0, LIMITS.MAX_RENT),
  areaId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
  addressLine: z.string().trim().max(255).default(""),
  availableFrom: z.preprocess(emptyToUndefined, z.coerce.date().optional()),
});
export type DraftListingInput = z.infer<typeof draftListingSchema>;

export const updateListingSchema = listingFieldsSchema.partial();
export type UpdateListingInput = z.infer<typeof updateListingSchema>;

/** Owner actions on their own listing. */
export const listingOwnerStatusSchema = z.object({
  action: z.enum(["MARK_RENTED", "RENEW"]),
});
export type ListingOwnerStatusInput = z.infer<typeof listingOwnerStatusSchema>;

/** The owner of an archived ad asks an admin to let it go live again. */
export const repostRequestSchema = z.object({
  message: z.string().trim().min(5, "Tell us in a few words why the ad should go back up").max(500),
});
export type RepostRequestInput = z.infer<typeof repostRequestSchema>;

/** Shown to the ad's owner. */
const moderationReason = z.string().trim().min(5, "Write a short reason for the owner").max(255);

/** Admin moderation. */
export const moderateListingSchema = z.discriminatedUnion("action", [
  /** Also puts an archived ad back. */
  z.object({ action: z.literal("APPROVE") }),
  z.object({ action: z.literal("REJECT"), reason: moderationReason }),
  z.object({ action: z.literal("ARCHIVE"), reason: moderationReason }),
  z.object({ action: z.literal("DECLINE_REPOST"), reason: moderationReason }),
]);
export type ModerateListingInput = z.infer<typeof moderateListingSchema>;
