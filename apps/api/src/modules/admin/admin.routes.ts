import { Router } from "express";
import { requireAdmin, requireAuth } from "../auth/auth.middleware.js";
import { getStats } from "./stats.service.js";

// Admin panel data that does not belong to one module
export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

adminRouter.get("/stats", async (_req, res) => {
  res.json({ success: true, data: await getStats() });
});
