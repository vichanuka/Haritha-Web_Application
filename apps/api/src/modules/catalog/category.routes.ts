import { Router } from "express";
import { listCategories } from "./category.service.js";

export const categoryRouter = Router();

categoryRouter.get("/list", async (_req, res) => {
  res.json({ success: true, data: await listCategories() });
});
