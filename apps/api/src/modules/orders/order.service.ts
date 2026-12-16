import type { OrderStatus } from "@haritha/shared/constants";
import type { PlaceOrderInput } from "@haritha/shared/schemas";
import { HttpError } from "../../core/errors.js";
import { env } from "../../core/env.js";
import { logger } from "../../core/logger.js";
import { clearCart } from "../cart/cart.service.js";
import { STRIPE_MIN_USD_CENTS } from "./currency.js";
import { OrderModel } from "./order.model.js";
import { buildLineItems, createCheckoutSession, totalUsdCents } from "./payment.js";
import { priceOrder } from "./pricing.js";

/**
 * Prices the order on the server, saves it, empties the cart and returns the
 * Stripe checkout URL.
 */
export const placeOrder = async (userId: string, input: PlaceOrderInput): Promise<string | null> => {
  const { items, amount } = await priceOrder(input.items);
  const lines = buildLineItems(items);
  const chargedUsdCents = totalUsdCents(lines);
  if (chargedUsdCents < STRIPE_MIN_USD_CENTS) {
    throw new HttpError(400, "Order total is below the minimum payment amount");
  }

  try {
    const order = await OrderModel.create({
      userId,
      items,
      amount,
      address: input.address,
      exchangeRate: env.LKR_PER_USD,
      chargedUsd: chargedUsdCents / 100,
    });
    await clearCart(userId);
    return await createCheckoutSession(order._id.toString(), lines);
  } catch (error) {
    logger.error({ err: error, userId }, "Could not start the payment");
    throw new HttpError(500, "Could not start the payment. Please try again.");
  }
};

export const listForUser = (userId: string) => OrderModel.find({ userId }).sort({ date: -1 });

export const listAll = () => OrderModel.find({}).sort({ date: -1 });

/** Returns false if there is no such order. */
export const updateStatus = async (orderId: string, status: OrderStatus): Promise<boolean> =>
  (await OrderModel.findByIdAndUpdate(orderId, { status })) !== null;
