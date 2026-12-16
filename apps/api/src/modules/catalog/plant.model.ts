import mongoose, { Schema, type Model } from "mongoose";
import type { PlantCategory } from "@haritha/shared/constants";

export interface Plant {
  name: string;
  description: string;
  /** Price in Sri Lankan rupees */
  price: number;
  /** File name under uploads/ */
  image: string;
  category: PlantCategory;
}

const plantSchema = new Schema<Plant>({
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  image: { type: String, required: true },
  category: { type: String, required: true },
});

export const PlantModel: Model<Plant> =
  (mongoose.models.plant as Model<Plant> | undefined) ?? mongoose.model<Plant>("plant", plantSchema);
