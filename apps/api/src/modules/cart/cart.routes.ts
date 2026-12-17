import { Router } from "express";
import { cartItemSchema, setCartItemSchema } from "@haritha/shared/schemas";
import { validate } from "../../core/middleware/validate.js";
import { requireAuth } from "../auth/auth.middleware.js";
import { addToCart, getCart, removeFromCart, setCartItem } from "./cart.controller.js";

export const cartRouter = Router();

cartRouter.use(requireAuth);
cartRouter.post("/add", validate(cartItemSchema), addToCart);
cartRouter.post("/remove", validate(cartItemSchema), removeFromCart);
cartRouter.post("/set", validate(setCartItemSchema), setCartItem);
cartRouter.post("/get", getCart);
