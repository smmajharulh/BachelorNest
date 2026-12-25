import { z } from "zod";
import { PAYMENT_METHODS, PAYMENT_PURPOSES } from "../constants/enums.js";
import { bdPhoneSchema } from "./common.js";

/** bKash / Nagad Transaction IDs are short uppercase letters + digits, e.g. 9FK3L2M8QX. */
export const trxIdSchema = z
  .string()
  .trim()
  .transform((v) => v.toUpperCase().replace(/\s/g, ""))
  .pipe(z.string().regex(/^[A-Z0-9]{6,20}$/, "Enter the Transaction ID from your bKash/Nagad message"));

export const createPaymentSchema = z
  .object({
    purpose: z.enum(PAYMENT_PURPOSES),
    listingId: z.string().min(1).optional(),
    method: z.enum(PAYMENT_METHODS),
    senderPhone: bdPhoneSchema,
    trxId: trxIdSchema,
  })
  .refine((v) => v.purpose !== "AD_POST" || !!v.listingId, { path: ["listingId"], message: "Missing ad" });
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;

export const reviewPaymentSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("APPROVE") }),
  z.object({ action: z.literal("REJECT"), note: z.string().trim().min(3, "Tell the user why").max(255) }),
]);
export type ReviewPaymentInput = z.infer<typeof reviewPaymentSchema>;

const optionalPhone = z.union([z.literal(""), bdPhoneSchema]);

export const updateSiteSettingsSchema = z
  .object({
    feesEnabled: z.boolean(),
    adFeeBdt: z.coerce.number().int().min(1).max(100_000),
    passFeeBdt: z.coerce.number().int().min(1).max(100_000),
    passDays: z.coerce.number().int().min(1).max(365),
    bkashNumber: optionalPhone,
    nagadNumber: optionalPhone,
  })
  .partial();
export type UpdateSiteSettingsInput = z.infer<typeof updateSiteSettingsSchema>;

export const superAdminLoginSchema = z.object({
  phone: bdPhoneSchema,
  password: z.string().min(1, "Enter your password").max(200),
});
export type SuperAdminLoginInput = z.infer<typeof superAdminLoginSchema>;

/** Super admin → any non-super-admin account. */
export const superAdminUserUpdateSchema = z
  .object({
    role: z.enum(["TENANT", "LANDLORD", "ADMIN"]),
    isBanned: z.boolean(),
    isVerifiedOwner: z.boolean(),
    /** The Google account email this person signs in with ("" removes it). */
    email: z.union([z.literal(""), z.email().max(191)]),
  })
  .partial();
export type SuperAdminUserUpdateInput = z.infer<typeof superAdminUserUpdateSchema>;
