import { Router } from "express";
import { updateSettingsSchema } from "@haritha/shared/schemas";
import { validate } from "../../core/middleware/validate.js";
import { requireAdmin, requireAuth } from "../auth/auth.middleware.js";
import { getSettings, updateSettings } from "./settings.service.js";

export const settingsRouter = Router();

/** Public: values the storefront shows (e.g. the delivery charge). */
settingsRouter.get("/", async (_req, res) => {
  const settings = await getSettings();
  res.json({ success: true, data: { deliveryFeeLkr: settings?.deliveryFeeLkr } });
});

/** Admin: change the settings. */
settingsRouter.put(
  "/",
  requireAuth,
  requireAdmin,
  validate(updateSettingsSchema),
  async (req, res) => {
    const settings = await updateSettings(req.body);
    res.json({
      success: true,
      message: "Settings saved",
      data: { deliveryFeeLkr: settings?.deliveryFeeLkr },
    });
  },
);
