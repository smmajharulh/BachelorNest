import type { Request, Response } from "express";
import { ok } from "../../utils/response.js";
import * as service from "./locations.service.js";

export async function listAreas(_req: Request, res: Response) {
  ok(res, await service.getAreaTree());
}

export async function listAmenities(_req: Request, res: Response) {
  ok(res, await service.getAmenities());
}

export async function listLandmarks(_req: Request, res: Response) {
  ok(res, await service.getLandmarks());
}
