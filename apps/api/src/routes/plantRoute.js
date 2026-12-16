import express from "express"
import { addPlant, listPlant, removePlant } from "../controllers/plantController.js"
import { requireAuth as authMiddleware, requireAdmin } from "../modules/auth/auth.middleware.js";
import { uploadImage, verifyImage } from "../core/middleware/upload.js";
import { validate } from "../core/middleware/validate.js";
import { addPlantSchema, removePlantSchema } from "@haritha/shared";

const plantRouter = express.Router();

plantRouter.post("/add", authMiddleware, requireAdmin, uploadImage, verifyImage, validate(addPlantSchema), addPlant)
plantRouter.get("/list", listPlant)
plantRouter.post("/remove", authMiddleware, requireAdmin, validate(removePlantSchema), removePlant);

export default plantRouter;
