import { Router } from "express";
import { ok } from "../../utils/response.js";
import { getSettings } from "./settings.service.js";

export const settingsRouter = Router();

/** Public: fees, prices and the bKash/Nagad numbers people send money to. */
settingsRouter.get("/", async (_req, res) => {
  ok(res, await getSettings());
});
