import type { UpdateSettingsInput } from "@haritha/shared";
import { DELIVERY_FEE_LKR } from "@haritha/shared/constants";
import { SETTINGS_ID, SettingsModel } from "./settings.model.js";

/** The store settings, created with defaults the first time. */
export const getSettings = () =>
  SettingsModel.findOneAndUpdate(
    { _id: SETTINGS_ID },
    { $setOnInsert: { _id: SETTINGS_ID } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  ).lean();

/** The delivery fee orders are charged now, in LKR. */
export const getDeliveryFee = async (): Promise<number> =>
  (await getSettings())?.deliveryFeeLkr ?? DELIVERY_FEE_LKR;

/** Admin: changes the settings. Orders already placed keep the fee they were charged. */
export const updateSettings = (input: UpdateSettingsInput) =>
  SettingsModel.findOneAndUpdate(
    { _id: SETTINGS_ID },
    { $set: input },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true },
  ).lean();
