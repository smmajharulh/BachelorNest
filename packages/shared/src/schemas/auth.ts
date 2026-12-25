import { z } from "zod";
import { bdPhoneSchema } from "./common.js";
import { GENDERS, OCCUPATIONS } from "../constants/enums.js";

/** Optional text field: "" means "clear it". */
const optionalText = (max: number, label: string) =>
  z.union([z.string().trim().max(max, `${label} must be at most ${max} characters`), z.literal("")]).optional();

export const sendOtpSchema = z.object({
  phone: bdPhoneSchema,
});
export type SendOtpInput = z.infer<typeof sendOtpSchema>;

export const verifyOtpSchema = z.object({
  phone: bdPhoneSchema,
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
  // Required only the first time (sign up)
  name: z.string().trim().min(2).max(100).optional(),
  role: z.enum(["TENANT", "LANDLORD"]).optional(),
});
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;

/** Profile fields a user can edit (admins can edit the same ones for tenants and landlords). */
const profileFields = {
  name: z.string().trim().min(2).max(100).optional(),
  email: z.union([z.email(), z.literal("")]).optional(),
  bio: z.string().trim().max(500).optional(),
  role: z.enum(["TENANT", "LANDLORD"]).optional(),

  // Tenant details (all optional, private to the user). "" clears a field.
  gender: z.union([z.enum(GENDERS), z.literal("")]).optional(),
  occupation: z.union([z.enum(OCCUPATIONS), z.literal("")]).optional(),
  university: optionalText(150, "University / workplace"),
  address: optionalText(300, "Address"),
  emergencyContactName: optionalText(100, "Emergency contact name"),
  emergencyContactPhone: z.union([bdPhoneSchema, z.literal("")]).optional(),
  emergencyContactRelation: optionalText(50, "Relation"),
};

// An emergency contact is only useful with both a name and a number.
function emergencyContactComplete(
  v: { emergencyContactName?: string; emergencyContactPhone?: string },
  ctx: z.RefinementCtx,
) {
  if (v.emergencyContactName && !v.emergencyContactPhone) {
    ctx.addIssue({ code: "custom", path: ["emergencyContactPhone"], message: "Add your emergency contact's mobile number" });
  }
  if (v.emergencyContactPhone && !v.emergencyContactName) {
    ctx.addIssue({ code: "custom", path: ["emergencyContactName"], message: "Add your emergency contact's name" });
  }
}

export const updateProfileSchema = z.object(profileFields).superRefine(emergencyContactComplete);
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

/** Admin editing a tenant's or landlord's profile: the same fields, plus their mobile number. */
export const adminUpdateProfileSchema = z
  .object({ ...profileFields, phone: bdPhoneSchema.optional() })
  .superRefine(emergencyContactComplete);
export type AdminUpdateProfileInput = z.infer<typeof adminUpdateProfileSchema>;

/** Google sign-in through Firebase. name/phone/role only on first sign-in (sign up). */
export const firebaseLoginSchema = z.object({
  idToken: z.string().min(20).max(5000),
  name: z.string().trim().min(2).max(100).optional(),
  phone: bdPhoneSchema.optional(),
  role: z.enum(["TENANT", "LANDLORD"]).optional(),
  /** Required when signing up as a tenant (ads can be "male only" / "female only"). */
  gender: z.enum(GENDERS).optional(),
});
export type FirebaseLoginInput = z.infer<typeof firebaseLoginSchema>;
