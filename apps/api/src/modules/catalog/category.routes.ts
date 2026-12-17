import { Router } from "express";
import { categoryInputSchema, updateCategorySchema } from "@haritha/shared/schemas";
import { validate } from "../../core/middleware/validate.js";
import { idParam } from "../../core/params.js";
import { requireAdmin, requireAuth } from "../auth/auth.middleware.js";
import * as categories from "./category.service.js";

export const categoryRouter = Router();

categoryRouter.get("/list", async (_req, res) => {
  res.json({ success: true, data: await categories.listCategories() });
});

// ---- admin ----
categoryRouter.get("/admin/list", requireAuth, requireAdmin, async (_req, res) => {
  res.json({ success: true, data: await categories.listAllCategories() });
});

categoryRouter.post(
  "/",
  requireAuth,
  requireAdmin,
  validate(categoryInputSchema),
  async (req, res) => {
    const data = await categories.createCategory(req.body);
    res.status(201).json({ success: true, message: "Category added", data });
  },
);

categoryRouter.patch(
  "/:id",
  requireAuth,
  requireAdmin,
  validate(updateCategorySchema),
  async (req, res) => {
    const data = await categories.updateCategory(idParam(req), req.body);
    res.json({ success: true, message: "Category updated", data });
  },
);

categoryRouter.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  await categories.deleteCategory(idParam(req));
  res.json({ success: true, message: "Category deleted" });
});
