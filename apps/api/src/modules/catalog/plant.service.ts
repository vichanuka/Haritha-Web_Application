import fs from "fs";
import path from "path";
import type { AddPlantInput } from "@haritha/shared";
import { UPLOADS_DIR } from "../../core/middleware/upload.js";
import { PlantModel } from "./plant.model.js";

export const listPlants = () => PlantModel.find({});

/** Saves a plant whose image is already in uploads/. Deletes the image if saving fails. */
export const createPlant = async (input: AddPlantInput, imageFile: Express.Multer.File) => {
  try {
    return await PlantModel.create({ ...input, image: imageFile.filename });
  } catch (error) {
    fs.unlink(imageFile.path, () => {});
    throw error;
  }
};

/** Deletes the plant and its image. Returns false if there was no such plant. */
export const deletePlant = async (id: string): Promise<boolean> => {
  const plant = await PlantModel.findByIdAndDelete(id);
  if (!plant) return false;
  // basename() keeps the delete inside uploads/, whatever is stored in the database
  fs.unlink(path.join(UPLOADS_DIR, path.basename(plant.image)), () => {});
  return true;
};
