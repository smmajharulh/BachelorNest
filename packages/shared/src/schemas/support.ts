import { z } from "zod";
import { bdPhoneSchema } from "./common.js";

/** What someone can send from the Contact us page. PHONE_CHANGE is visible to the super admin only. */
export const SUPPORT_TYPES = ["PROBLEM", "PHONE_CHANGE"] as const;
export type SupportType = (typeof SUPPORT_TYPES)[number];

export const createSupportRequestSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("PROBLEM"),
    message: z.string().trim().min(10, "Write at least 10 characters").max(1000),
  }),
  z.object({
    type: z.literal("PHONE_CHANGE"),
    newPhone: bdPhoneSchema,
    message: z.string().trim().max(1000).optional(),
  }),
]);
export type CreateSupportRequestInput = z.infer<typeof createSupportRequestSchema>;

/** Resolving a PHONE_CHANGE request also changes the user's number. */
export const resolveSupportRequestSchema = z.object({ status: z.enum(["RESOLVED", "DISMISSED"]) });
export type ResolveSupportRequestInput = z.infer<typeof resolveSupportRequestSchema>;
