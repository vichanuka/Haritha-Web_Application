import type { PlaceOrderInput } from "@haritha/shared/schemas";
import { HttpError } from "../../core/errors.js";
import { ACTIVE, PlantModel } from "../catalog/plant.model.js";
import type { OrderLine } from "./order.model.js";

export interface PricedOrder {
  items: OrderLine[];
  /** LKR */
  subtotal: number;
  /** LKR */
  deliveryFee: number;
  /** LKR, including delivery */
  amount: number;
}

/**
 * Builds the order lines from the database. Only plant ids and quantities come
 * from the request; prices sent by the browser are never used.
 */
export const priceOrder = async (
  requested: PlaceOrderInput["items"],
  deliveryFee: number,
): Promise<PricedOrder> => {
  const plants = await PlantModel.find({ _id: { $in: requested.map((i) => i._id) }, ...ACTIVE });
  const plantsById = new Map(plants.map((p) => [p._id.toString(), p]));

  const items = requested.map((item): OrderLine => {
    const plant = plantsById.get(item._id);
    if (!plant) throw new HttpError(400, "Some items in your cart are no longer available");
    // stock null = not tracked
    if (plant.stock !== null && plant.stock !== undefined && item.quantity > plant.stock) {
      throw new HttpError(
        400,
        plant.stock === 0
          ? `${plant.name} is out of stock`
          : `Only ${plant.stock} ${plant.name} left in stock`,
      );
    }
    return {
      _id: plant._id,
      name: plant.name,
      image: plant.image,
      price: plant.price,
      quantity: item.quantity,
    };
  });

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  return { items, subtotal, deliveryFee, amount: subtotal + deliveryFee };
};
