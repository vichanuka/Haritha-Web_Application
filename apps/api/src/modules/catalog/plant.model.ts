import mongoose, { Schema, type Model } from "mongoose";
import type { PlantCategory } from "@haritha/shared/constants";

export interface Plant {
  name: string;
  /** URL name, e.g. "mango". Set for every plant by the migration and on create. */
  slug?: string;
  description: string;
  /** Price in Sri Lankan rupees */
  price: number;
  /** Main image: file name under uploads/ */
  image: string;
  /** All images, main image first (file names under uploads/) */
  images: string[];
  /** Category name (see the categories collection) */
  category: PlantCategory;
  /** Units in stock; null = stock is not tracked yet */
  stock: number | null;
  /** Hidden plants are not listed and cannot be ordered */
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const plantSchema = new Schema<Plant>(
  {
    name: { type: String, required: true },
    slug: { type: String },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    image: { type: String, required: true },
    images: { type: [String], default: [] },
    category: { type: String, required: true },
    stock: { type: Number, default: null, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// Unique only where a slug is set, so plants saved before the migration do not clash
plantSchema.index(
  { slug: 1 },
  { unique: true, partialFilterExpression: { slug: { $type: "string" } } },
);
plantSchema.index({ category: 1 });

export const PlantModel: Model<Plant> =
  (mongoose.models.plant as Model<Plant> | undefined) ??
  mongoose.model<Plant>("plant", plantSchema);

/** Plants the storefront may show and sell. Plants saved before isActive existed count as active. */
export const ACTIVE = { isActive: { $ne: false } } as const;
