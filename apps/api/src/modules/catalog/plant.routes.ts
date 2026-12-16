import { Router } from "express";
import { addPlantSchema, removePlantSchema } from "@haritha/shared/schemas";
import { uploadImage, verifyImage } from "../../core/middleware/upload.js";
import { validate } from "../../core/middleware/validate.js";
import { requireAdmin, requireAuth } from "../auth/auth.middleware.js";
import { addPlant, listPlant, removePlant } from "./plant.controller.js";

export const plantRouter = Router();

plantRouter.get("/list", listPlant);
plantRouter.post(
  "/add",
  requireAuth,
  requireAdmin,
  uploadImage,
  verifyImage,
  validate(addPlantSchema),
  addPlant,
);
plantRouter.post("/remove", requireAuth, requireAdmin, validate(removePlantSchema), removePlant);
