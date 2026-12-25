import { Router } from "express";
import {
  createInquirySchema,
  createReportSchema,
  type CreateInquiryInput,
  type CreateReportInput,
} from "@bachelornest/shared";
import { rateLimit } from "express-rate-limit";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { param } from "../../utils/params.js";
import { created } from "../../utils/response.js";
import * as inquiries from "../inquiries/inquiries.service.js";
import * as reports from "../reports/reports.service.js";

/** Per-listing actions by other users. Mounted under /listings. */
export const listingEngagementRouter = Router();

const engagementLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 15,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, error: { message: "Slow down — try again in a few minutes." } },
});

listingEngagementRouter.post(
  "/:id/inquiries",
  requireAuth,
  engagementLimiter,
  validate({ body: createInquirySchema }),
  async (req, res) => {
    created(res, await inquiries.create(param(req, "id"), req.user!, res.locals.body as CreateInquiryInput));
  },
);

listingEngagementRouter.post(
  "/:id/report",
  requireAuth,
  engagementLimiter,
  validate({ body: createReportSchema }),
  async (req, res) => {
    created(res, await reports.create(param(req, "id"), req.user!, res.locals.body as CreateReportInput));
  },
);
