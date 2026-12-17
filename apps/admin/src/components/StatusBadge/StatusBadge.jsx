import React from "react";

const STATUS_COLOURS = {
  "Order Processing": "badge-amber",
  "Out for Delivery": "badge-blue",
  Delivered: "badge-green",
};

/** Delivery status of an order */
export const StatusBadge = ({ status }) => (
  <span className={`badge ${STATUS_COLOURS[status] ?? ""}`}>{status}</span>
);

/** Whether the order was paid through Stripe */
export const PaymentBadge = ({ paid }) => (
  <span className={`badge ${paid ? "badge-green" : "badge-red"}`}>{paid ? "Paid" : "Unpaid"}</span>
);
