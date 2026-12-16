import mongoose, { Schema, type Model } from "mongoose";

/** A plant category. Plants refer to it by name (plant.category). */
export interface Category {
  name: string;
  slug: string;
  /** Lower comes first in menus */
  sortOrder: number;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const categorySchema = new Schema<Category>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const CategoryModel: Model<Category> =
  (mongoose.models.category as Model<Category> | undefined) ??
  mongoose.model<Category>("category", categorySchema);
