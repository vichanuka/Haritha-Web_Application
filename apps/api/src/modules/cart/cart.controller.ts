import type { Request, RequestHandler } from "express";
import * as cart from "./cart.service.js";

// requireAuth runs first, so req.user is always set here.
const userId = (req: Request): string => req.user!.id;

export const addToCart: RequestHandler = async (req, res) => {
  await cart.addItem(userId(req), req.body.itemId);
  res.json({ success: true, message: "Added To Cart" });
};

export const removeFromCart: RequestHandler = async (req, res) => {
  await cart.removeItem(userId(req), req.body.itemId);
  res.json({ success: true, message: "Removed From Cart" });
};

export const getCart: RequestHandler = async (req, res) => {
  res.json({ success: true, cartData: await cart.getCart(userId(req)) });
};
