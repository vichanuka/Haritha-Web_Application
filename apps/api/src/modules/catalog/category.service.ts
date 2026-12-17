import type { CategoryInput, UpdateCategoryInput } from "@haritha/shared";
import { HttpError } from "../../core/errors.js";
import { uniqueSlug } from "../../core/slug.js";
import { CategoryModel } from "./category.model.js";
import { PlantModel } from "./plant.model.js";

/** Active categories in menu order. */
export const listCategories = () =>
  CategoryModel.find({ isActive: true })
    .sort({ sortOrder: 1, name: 1 })
    .select("name slug sortOrder")
    .lean();

/** Admin: every category, with how many plants use each. */
export const listAllCategories = async () => {
  const [categories, counts] = await Promise.all([
    CategoryModel.find().sort({ sortOrder: 1, name: 1 }).lean(),
    PlantModel.aggregate<{ _id: string; count: number }>([
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]),
  ]);
  const countByName = new Map(counts.map((c) => [c._id, c.count]));
  return categories.map((c) => ({ ...c, plantCount: countByName.get(c.name) ?? 0 }));
};

/** Throws 400 unless a category with this name exists. */
export const assertCategoryExists = async (name: string): Promise<void> => {
  if (!(await CategoryModel.exists({ name }))) throw new HttpError(400, "Invalid category");
};

const assertNameFree = async (name: string, exceptId?: string): Promise<void> => {
  const clash = await CategoryModel.exists({
    name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
    ...(exceptId ? { _id: { $ne: exceptId } } : {}),
  });
  if (clash) throw new HttpError(409, "A category with this name already exists");
};

export const createCategory = async (input: CategoryInput) => {
  await assertNameFree(input.name);
  const slug = await uniqueSlug(input.name, (slug) => CategoryModel.exists({ slug }));
  const last = await CategoryModel.findOne().sort({ sortOrder: -1 }).select("sortOrder").lean();
  return CategoryModel.create({
    ...input,
    slug,
    sortOrder: input.sortOrder ?? (last ? last.sortOrder + 1 : 0),
  });
};

/**
 * Updates a category. Plants refer to their category by name, so a rename is
 * carried over to every plant in it. The slug is kept so links stay valid.
 */
export const updateCategory = async (id: string, input: UpdateCategoryInput) => {
  const category = await CategoryModel.findById(id);
  if (!category) throw new HttpError(404, "Category not found");
  const oldName = category.name;
  if (input.name && input.name !== oldName) await assertNameFree(input.name, id);
  category.set(input);
  await category.save();
  if (category.name !== oldName) {
    await PlantModel.updateMany({ category: oldName }, { $set: { category: category.name } });
  }
  return category;
};

/** Deletes a category that no plant uses. */
export const deleteCategory = async (id: string) => {
  const category = await CategoryModel.findById(id);
  if (!category) throw new HttpError(404, "Category not found");
  const inUse = await PlantModel.countDocuments({ category: category.name });
  if (inUse > 0) {
    throw new HttpError(
      409,
      `${inUse} plant${inUse === 1 ? " uses" : "s use"} this category. Move or remove them first, or hide the category.`,
    );
  }
  await category.deleteOne();
};
