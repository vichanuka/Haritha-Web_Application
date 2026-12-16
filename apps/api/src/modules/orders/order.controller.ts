import type { Request, RequestHandler } from "express";
import * as orders from "./order.service.js";

// requireAuth runs first on these routes, so req.user is always set.
const userId = (req: Request): string => req.user!.id;

export const placeOrder: RequestHandler = async (req, res) => {
  const checkoutUrl = await orders.placeOrder(userId(req), req.body);
  res.json({ success: true, success_url: checkoutUrl });
};

export const userOrders: RequestHandler = async (req, res) => {
  res.json({ success: true, data: await orders.listForUser(userId(req)) });
};

/** Admin only. */
export const listOrders: RequestHandler = async (_req, res) => {
  res.json({ success: true, data: await orders.listAll() });
};

/** Admin only. */
export const updateStatus: RequestHandler = async (req, res) => {
  if (!(await orders.updateStatus(req.body.orderId, req.body.status))) {
    res.status(404).json({ success: false, message: "Order not found" });
    return;
  }
  res.json({ success: true, message: "Status Updated" });
};
