import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { createSupportRequestSchema, type CreateSupportRequestInput } from "@bachelornest/shared";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { created, ok } from "../../utils/response.js";
import * as service from "./support.service.js";

/** The Contact us page. Staff read these under /admin/support and /super-admin/phone-requests. */
export const supportRouter = Router();

supportRouter.use(requireAuth);

const supportLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, error: { message: "Slow down — try again in a few minutes." } },
});

supportRouter.post("/", supportLimiter, validate({ body: createSupportRequestSchema }), async (req, res) => {
  created(res, await service.create(req.user!.id, res.locals.body as CreateSupportRequestInput));
});

supportRouter.get("/mine", async (req, res) => {
  ok(res, await service.listMine(req.user!.id));
});
