import { SETTINGS_ID, SettingsModel } from "./settings.model.js";

/** The store settings, created with defaults the first time. */
export const getSettings = () =>
  SettingsModel.findOneAndUpdate(
    { _id: SETTINGS_ID },
    { $setOnInsert: { _id: SETTINGS_ID } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  ).lean();
