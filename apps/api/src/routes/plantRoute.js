import express from "express"
import { addPlant, listPlant, removePlant } from "../controllers/plantController.js"
import authMiddleware, { requireAdmin } from "../middleware/auth.js";
import { uploadImage, verifyImage } from "../core/middleware/upload.js";
import { validate } from "../core/middleware/validate.js";
import { addPlantSchema, removePlantSchema } from "@haritha/shared";

const plantRouter = express.Router();

plantRouter.post("/add", authMiddleware, requireAdmin, uploadImage, verifyImage, validate(addPlantSchema), addPlant)
plantRouter.get("/list", listPlant)
plantRouter.post("/remove", authMiddleware, requireAdmin, validate(removePlantSchema), removePlant);

export default plantRouter;
