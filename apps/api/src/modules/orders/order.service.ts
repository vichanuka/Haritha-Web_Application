import type { OrderStatus } from "@haritha/shared/constants";
import type { PlaceOrderInput } from "@haritha/shared/schemas";
import { nextSequence } from "../../core/counter.js";
import { HttpError } from "../../core/errors.js";
import { env } from "../../core/env.js";
import { logger } from "../../core/logger.js";
import { clearCart } from "../cart/cart.service.js";
import { getDeliveryFee } from "../settings/settings.service.js";
import { STRIPE_MIN_USD_CENTS } from "./currency.js";
import { formatOrderNumber, OrderModel } from "./order.model.js";
import { buildLineItems, createCheckoutSession, totalUsdCents } from "./payment.js";
import { priceOrder } from "./pricing.js";

/**
 * Prices the order on the server, saves it, empties the cart and returns the
 * Stripe checkout URL.
 */
export const placeOrder = async (
  userId: string,
  input: PlaceOrderInput,
): Promise<string | null> => {
  const { items, subtotal, deliveryFee, amount } = await priceOrder(
    input.items,
    await getDeliveryFee(),
  );
  const lines = buildLineItems(items, deliveryFee);
  const chargedUsdCents = totalUsdCents(lines);
  if (chargedUsdCents < STRIPE_MIN_USD_CENTS) {
    throw new HttpError(400, "Order total is below the minimum payment amount");
  }

  try {
    const orderNumber = formatOrderNumber(await nextSequence("order"));
    const order = await OrderModel.create({
      orderNumber,
      userId,
      items,
      subtotal,
      deliveryFee,
      amount,
      statusHistory: [{ status: "Order Processing", at: new Date() }],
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

/** Sets the status and records the change in statusHistory. Returns false if there is no such order. */
export const updateStatus = async (orderId: string, status: OrderStatus): Promise<boolean> => {
  const order = await OrderModel.findById(orderId).select("status");
  if (!order) return false;
  if (order.status !== status) {
    await OrderModel.updateOne(
      { _id: orderId },
      { status, $push: { statusHistory: { status, at: new Date() } } },
    );
  }
  return true;
};
