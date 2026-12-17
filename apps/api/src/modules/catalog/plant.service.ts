import fs from "fs";
import path from "path";
import type { AddPlantInput, UpdatePlantInput } from "@haritha/shared";
import { HttpError } from "../../core/errors.js";
import { UPLOADS_DIR } from "../../core/middleware/upload.js";
import { uniqueSlug } from "../../core/slug.js";
import { assertCategoryExists } from "./category.service.js";
import { ACTIVE, PlantModel } from "./plant.model.js";

/** Plants on sale (hidden plants are left out). */
export const listPlants = () => PlantModel.find(ACTIVE);

/** Admin: every plant, hidden ones included, newest first. */
export const listAllPlants = () => PlantModel.find().sort({ createdAt: -1, _id: -1 }).lean();

/** Saves a plant whose image is already in uploads/. Deletes the image if saving fails. */
export const createPlant = async (input: AddPlantInput, imageFile: Express.Multer.File) => {
  try {
    await assertCategoryExists(input.category);
    const slug = await uniqueSlug(input.name, (slug) => PlantModel.exists({ slug }));
    return await PlantModel.create({
      ...input,
      slug,
      image: imageFile.filename,
      images: [imageFile.filename],
    });
  } catch (error) {
    fs.unlink(imageFile.path, () => {});
    throw error;
  }
};

/** Admin edit. The slug is kept when the name changes, so links stay valid. */
export const updatePlant = async (id: string, input: UpdatePlantInput) => {
  if (input.category) await assertCategoryExists(input.category);
  const plant = await PlantModel.findByIdAndUpdate(
    id,
    { $set: input },
    { returnDocument: "after", runValidators: true },
  ).lean();
  if (!plant) throw new HttpError(404, "Plant not found");
  return plant;
};

/** Deletes the plant and its image. Returns false if there was no such plant. */
export const deletePlant = async (id: string): Promise<boolean> => {
  const plant = await PlantModel.findByIdAndDelete(id);
  if (!plant) return false;
  // basename() keeps the delete inside uploads/, whatever is stored in the database
  fs.unlink(path.join(UPLOADS_DIR, path.basename(plant.image)), () => {});
  return true;
};

/**
 * Takes sold units off the stock of each plant whose stock is tracked
 * (never below 0). Plants with stock null are left alone.
 */
export const reduceStock = async (sold: { _id: unknown; quantity: number }[]): Promise<void> => {
  await Promise.all(
    sold
      .filter((line) => line._id && line.quantity > 0)
      .map((line) =>
        PlantModel.updateOne(
          { _id: line._id, stock: { $ne: null } },
          [{ $set: { stock: { $max: [0, { $subtract: ["$stock", line.quantity] }] } } }],
          // an update pipeline (needed for the "not below 0" calculation)
          { updatePipeline: true },
        ),
      ),
  );
};
