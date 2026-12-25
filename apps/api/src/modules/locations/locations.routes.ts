import { Router } from "express";
import * as controller from "./locations.controller.js";

export const locationsRouter = Router();

locationsRouter.get("/areas", controller.listAreas);
locationsRouter.get("/amenities", controller.listAmenities);
locationsRouter.get("/landmarks", controller.listLandmarks);
