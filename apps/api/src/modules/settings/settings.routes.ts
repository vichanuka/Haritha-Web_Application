import { Router } from "express";
import { getSettings } from "./settings.service.js";

export const settingsRouter = Router();

/** Public: values the storefront shows (e.g. the delivery charge). */
settingsRouter.get("/", async (_req, res) => {
  const settings = await getSettings();
  res.json({ success: true, data: { deliveryFeeLkr: settings?.deliveryFeeLkr } });
});
