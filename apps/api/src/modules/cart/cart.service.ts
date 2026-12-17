import type { CartData } from "@haritha/shared/types";
import { HttpError } from "../../core/errors.js";
import { PlantModel } from "../catalog/plant.model.js";
import { UserModel } from "../users/user.model.js";

// Cart quantities change with single atomic database updates ($inc), so quick
// repeated clicks are never lost. itemId is validated as an ObjectId before it
// gets here, so it is safe to use in the field path.

export const addItem = async (userId: string, itemId: string): Promise<void> => {
  if (!(await PlantModel.exists({ _id: itemId }))) {
    throw new HttpError(404, "This plant is no longer available");
  }
  const result = await UserModel.updateOne(
    { _id: userId },
    { $inc: { [`cartData.${itemId}`]: 1 } },
  );
  if (result.matchedCount === 0) throw new HttpError(401, "Please log in");
};

export const removeItem = async (userId: string, itemId: string): Promise<void> => {
  const path = `cartData.${itemId}`;
  // Decrease only above 0, then drop the entry when it reaches 0.
  await UserModel.updateOne({ _id: userId, [path]: { $gt: 0 } }, { $inc: { [path]: -1 } });
  await UserModel.updateOne({ _id: userId, [path]: { $lte: 0 } }, { $unset: { [path]: "" } });
};

/** Sets the quantity of one item; 0 removes it from the cart. */
export const setItem = async (userId: string, itemId: string, quantity: number): Promise<void> => {
  const path = `cartData.${itemId}`;
  if (quantity === 0) {
    await UserModel.updateOne({ _id: userId }, { $unset: { [path]: "" } });
    return;
  }
  if (!(await PlantModel.exists({ _id: itemId }))) {
    throw new HttpError(404, "This plant is no longer available");
  }
  const result = await UserModel.updateOne({ _id: userId }, { $set: { [path]: quantity } });
  if (result.matchedCount === 0) throw new HttpError(401, "Please log in");
};

export const getCart = async (userId: string): Promise<CartData> => {
  const user = await UserModel.findById(userId).select("cartData").lean();
  if (!user) throw new HttpError(401, "Please log in");
  return user.cartData ?? {};
};

export const clearCart = async (userId: string): Promise<void> => {
  await UserModel.updateOne({ _id: userId }, { cartData: {} });
};
