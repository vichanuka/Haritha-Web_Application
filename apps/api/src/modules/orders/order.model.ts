import mongoose, { Schema, type Model, type SchemaDefinitionProperty, type Types } from "mongoose";
import { ORDER_STATUSES, type OrderStatus } from "@haritha/shared/constants";
import type { Address } from "@haritha/shared/schemas";

/** A copy of the plant at the time of purchase (later price changes do not affect it). */
export interface OrderLine {
  _id: Types.ObjectId;
  name: string;
  image: string;
  /** Unit price in LKR */
  price: number;
  quantity: number;
}

export interface Order {
  userId: string;
  items: OrderLine[];
  /** Total in LKR, including delivery */
  amount: number;
  address: Address;
  status: OrderStatus;
  date: Date;
  payment: boolean;
  /** LKR per 1 USD used for this order */
  exchangeRate?: number;
  /** Amount charged through Stripe, in USD */
  chargedUsd?: number;
}

const orderSchema = new Schema<Order>({
  userId: { type: String, required: true },
  // Untyped array, exactly as before; a sub-schema would drop fields older orders carry.
  items: { type: Array, required: true } as unknown as SchemaDefinitionProperty<OrderLine[]>,
  amount: { type: Number, required: true },
  address: { type: Schema.Types.Mixed, required: true },
  status: { type: String, enum: ORDER_STATUSES, default: "Order Processing" },
  date: { type: Date, default: Date.now }, // function: evaluated per order, not once at startup
  payment: { type: Boolean, default: false },
  exchangeRate: { type: Number },
  chargedUsd: { type: Number },
});

export const OrderModel: Model<Order> =
  (mongoose.models.order as Model<Order> | undefined) ?? mongoose.model<Order>("order", orderSchema);
