import { z } from "zod";
import { REPORT_REASONS } from "../constants/enums.js";

export const INQUIRY_STATUSES = ["NEW", "READ", "REPLIED", "CLOSED"] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

export const REPORT_STATUSES = ["OPEN", "RESOLVED", "DISMISSED"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

/** Tenant → landlord message about a listing. */
export const createInquirySchema = z.object({
  message: z.string().trim().min(10, "Write at least 10 characters").max(1000),
  shareMyPhone: z.boolean().default(true),
});
export type CreateInquiryInput = z.infer<typeof createInquirySchema>;

export const updateInquirySchema = z.object({
  status: z.enum(["READ", "REPLIED", "CLOSED"]),
});
export type UpdateInquiryInput = z.infer<typeof updateInquirySchema>;

export const createReportSchema = z.object({
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(1000).optional(),
});
export type CreateReportInput = z.infer<typeof createReportSchema>;

/** Admin handles a report; optionally takes the listing down at the same time. */
export const resolveReportSchema = z.object({
  status: z.enum(["RESOLVED", "DISMISSED"]),
  rejectListing: z.boolean().default(false),
  note: z.string().trim().max(255).optional(),
});
export type ResolveReportInput = z.infer<typeof resolveReportSchema>;

export const REPORT_REASON_LABELS: Record<(typeof REPORT_REASONS)[number], { en: string; bn: string }> = {
  FAKE: { en: "Fake or doesn't exist", bn: "ভুয়া বা অস্তিত্ব নেই" },
  ALREADY_RENTED: { en: "Already rented", bn: "ইতিমধ্যে ভাড়া হয়ে গেছে" },
  SCAM: { en: "Scam / asked for money upfront", bn: "প্রতারণা / আগে টাকা চেয়েছে" },
  WRONG_INFO: { en: "Wrong price or details", bn: "ভুল দাম বা তথ্য" },
  OFFENSIVE: { en: "Offensive content", bn: "আপত্তিকর বিষয়বস্তু" },
  OTHER: { en: "Something else", bn: "অন্য কিছু" },
};
