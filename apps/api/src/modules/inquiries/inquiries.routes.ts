import { Router } from "express";
import { updateInquirySchema, type UpdateInquiryInput } from "@bachelornest/shared";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { param } from "../../utils/params.js";
import { ok } from "../../utils/response.js";
import * as service from "./inquiries.service.js";

/** Mounted at /inquiries. (Creating one lives under /listings/:id/inquiries.) */
export const inquiriesRouter = Router();

inquiriesRouter.use(requireAuth);

inquiriesRouter.get("/received", async (req, res) => {
  ok(res, await service.received(req.user!.id));
});

inquiriesRouter.get("/sent", async (req, res) => {
  ok(res, await service.sent(req.user!.id));
});

inquiriesRouter.get("/unread-count", async (req, res) => {
  ok(res, { count: await service.unreadCount(req.user!.id) });
});

inquiriesRouter.patch("/:id", validate({ body: updateInquirySchema }), async (req, res) => {
  ok(res, await service.updateStatus(param(req, "id"), req.user!, res.locals.body as UpdateInquiryInput));
});
