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

export interface StatusChange {
  status: OrderStatus;
  at: Date;
}

/** "HEP-000123" for sequence number 123 */
export const formatOrderNumber = (seq: number): string => `HEP-${String(seq).padStart(6, "0")}`;

export interface Order {
  /** Human-friendly number shown to customers, e.g. HEP-000123. Set for every order by the migration and on create. */
  orderNumber?: string;
  userId: string;
  items: OrderLine[];
  /** LKR, items only */
  subtotal?: number;
  /** LKR */
  deliveryFee?: number;
  /** Total in LKR, including delivery */
  amount: number;
  address: Address;
  status: OrderStatus;
  /** Every status the order has had, oldest first */
  statusHistory: StatusChange[];
  /** When the order was placed (kept alongside createdAt for the current clients) */
  date: Date;
  payment: boolean;
  /** LKR per 1 USD used for this order */
  exchangeRate?: number;
  /** Amount charged through Stripe, in USD */
  chargedUsd?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const statusChangeSchema = new Schema<StatusChange>(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    at: { type: Date, required: true },
  },
  { _id: false },
);

const orderSchema = new Schema<Order>(
  {
    orderNumber: { type: String },
    userId: { type: String, required: true },
    // Untyped array, exactly as before; a sub-schema would drop fields older orders carry.
    items: { type: Array, required: true } as unknown as SchemaDefinitionProperty<OrderLine[]>,
    subtotal: { type: Number },
    deliveryFee: { type: Number },
    amount: { type: Number, required: true },
    address: { type: Schema.Types.Mixed, required: true },
    status: { type: String, enum: ORDER_STATUSES, default: "Order Processing" },
    statusHistory: { type: [statusChangeSchema], default: [] },
    date: { type: Date, default: Date.now }, // function: evaluated per order, not once at startup
    payment: { type: Boolean, default: false },
    exchangeRate: { type: Number },
    chargedUsd: { type: Number },
  },
  { timestamps: true },
);

// Unique only where set, so orders saved before the migration do not clash
orderSchema.index(
  { orderNumber: 1 },
  { unique: true, partialFilterExpression: { orderNumber: { $type: "string" } } },
);
orderSchema.index({ userId: 1, date: -1 });

export const OrderModel: Model<Order> =
  (mongoose.models.order as Model<Order> | undefined) ??
  mongoose.model<Order>("order", orderSchema);
