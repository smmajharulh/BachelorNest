import { Router } from "express";
import { createPaymentSchema, type CreatePaymentInput } from "@bachelornest/shared";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { created, ok } from "../../utils/response.js";
import * as service from "./payments.service.js";

export const paymentsRouter = Router();

paymentsRouter.use(requireAuth);

paymentsRouter.get("/mine", async (req, res) => {
  ok(res, await service.listMine(req.user!.id));
});

paymentsRouter.post("/", validate({ body: createPaymentSchema }), async (req, res) => {
  created(res, await service.create(req.user!, res.locals.body as CreatePaymentInput));
});
