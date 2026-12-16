import { CategoryModel } from "./category.model.js";

/** Active categories in menu order. */
export const listCategories = () =>
  CategoryModel.find({ isActive: true })
    .sort({ sortOrder: 1, name: 1 })
    .select("name slug sortOrder")
    .lean();
