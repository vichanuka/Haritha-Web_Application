// Stripe checkout. Payments are out of scope of the current milestones, so the
// behaviour here is unchanged: Stripe charges USD, converted from LKR prices.
import type { Request, Response } from "express";
import Stripe from "stripe";
import { env } from "../../core/env.js";
import { logger } from "../../core/logger.js";
import { reduceStock } from "../catalog/plant.service.js";
import { lkrToUsdCents } from "./currency.js";
import { OrderModel, type OrderLine } from "./order.model.js";

const stripe = new Stripe(env.STRIPE_SECRET_KEY);

type LineItem = Stripe.Checkout.SessionCreateParams.LineItem;

/**
 * One USD line per plant plus the delivery charge (rupee price shown in the
 * description). No delivery line when delivery is free.
 */
export const buildLineItems = (items: OrderLine[], deliveryFee: number): LineItem[] => [
  ...items.map((item) => ({
    price_data: {
      currency: "usd",
      product_data: { name: item.name, description: `Rs ${item.price} each` },
      unit_amount: lkrToUsdCents(item.price),
    },
    quantity: item.quantity,
  })),
  ...(deliveryFee > 0
    ? [
        {
          price_data: {
            currency: "usd",
            product_data: { name: "Delivery Charges", description: `Rs ${deliveryFee}` },
            unit_amount: lkrToUsdCents(deliveryFee),
          },
          quantity: 1,
        },
      ]
    : []),
];

export const totalUsdCents = (lines: LineItem[]): number =>
  lines.reduce((sum, l) => sum + (l.price_data?.unit_amount ?? 0) * (l.quantity ?? 1), 0);

/** Returns the Stripe checkout URL for the order. */
export const createCheckoutSession = async (
  orderId: string,
  lines: LineItem[],
): Promise<string | null> => {
  const session = await stripe.checkout.sessions.create({
    line_items: lines,
    mode: "payment",
    success_url: `${env.FRONTEND_URL}/verify?success=true&orderId=${orderId}`,
    cancel_url: `${env.FRONTEND_URL}/verify?success=false&orderId=${orderId}`,
  });
  return session.url;
};

/**
 * Called by the storefront after the Stripe redirect. Unchanged behaviour:
 * it trusts the "success" flag from the URL (to be replaced by a Stripe webhook).
 */
export const verifyOrder = async (req: Request, res: Response): Promise<void> => {
  const { orderId, success } = req.body ?? {};
  try {
    if (success == "true") {
      // Only the call that turns the order paid reduces the stock, so a
      // repeated verify (e.g. a page reload) does not take it off twice.
      const paid = await OrderModel.findOneAndUpdate(
        { _id: orderId, payment: { $ne: true } },
        { payment: true },
      ).lean();
      if (paid) {
        await reduceStock(paid.items).catch((err) =>
          logger.error({ err, orderId }, "Could not reduce the stock for a paid order"),
        );
      }
      res.json({ success: true, message: "Paid" });
    } else {
      await OrderModel.findByIdAndDelete(orderId);
      res.json({ success: false, message: "Not Paid" });
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "Error" });
  }
};
