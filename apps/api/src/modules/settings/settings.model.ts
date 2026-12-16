import mongoose, { Schema, type Model } from "mongoose";
import { DELIVERY_FEE_LKR } from "@haritha/shared/constants";

/** Store-wide settings: one document with _id "store". */
export interface Settings {
  _id: string;
  /** Flat delivery charge in LKR (not yet used by checkout, which still uses DELIVERY_FEE_LKR) */
  deliveryFeeLkr: number;
  updatedAt?: Date;
}

export const SETTINGS_ID = "store";

const settingsSchema = new Schema<Settings>(
  {
    _id: { type: String, default: SETTINGS_ID },
    deliveryFeeLkr: { type: Number, default: DELIVERY_FEE_LKR, min: 0 },
  },
  { timestamps: { createdAt: false, updatedAt: true } },
);

export const SettingsModel: Model<Settings> =
  (mongoose.models.settings as Model<Settings> | undefined) ??
  mongoose.model<Settings>("settings", settingsSchema, "settings");
