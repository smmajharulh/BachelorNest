import { param } from "../../utils/params.js";
import { Router } from "express";
import { updateProfileSchema, type UpdateProfileInput } from "@bachelornest/shared";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { ok } from "../../utils/response.js";
import * as service from "./users.service.js";
import { imageUpload } from "../../middleware/upload.js";
import { ApiError } from "../../utils/ApiError.js";
import type { Response } from "express";

/** Private images: never cached by browsers or proxies, never sniffed as anything but an image. */
export function sendPrivateImage(res: Response, bytes: Buffer) {
  res.set({ "Content-Type": "image/webp", "Cache-Control": "private, no-store", "Cross-Origin-Resource-Policy": "same-site" });
  res.send(bytes);
}

const oneImage = imageUpload.single("image");
function requireFile(file: Express.Multer.File | undefined) {
  if (!file) throw ApiError.badRequest("Choose a photo to upload");
  return file;
}

export const usersRouter = Router();

usersRouter.patch("/me", requireAuth, validate({ body: updateProfileSchema }), async (req, res) => {
  ok(res, await service.updateProfile(req.user!.id, res.locals.body as UpdateProfileInput));
});

usersRouter.post("/me/avatar", requireAuth, oneImage, async (req, res) => {
  ok(res, await service.setAvatar(req.user!.id, requireFile(req.file)));
});
usersRouter.delete("/me/avatar", requireAuth, async (req, res) => {
  ok(res, await service.removeAvatar(req.user!.id));
});

usersRouter.post("/me/id-card", requireAuth, oneImage, async (req, res) => {
  ok(res, await service.setIdCard(req.user!.id, requireFile(req.file)));
});
usersRouter.get("/me/id-card", requireAuth, async (req, res) => {
  sendPrivateImage(res, await service.readIdCard(req.user!.id));
});

usersRouter.get("/:id", async (req, res) => {
  ok(res, await service.getOwnerProfile(param(req, "id")));
});
