import { Router } from "express";
import { placeOrderSchema, updateStatusSchema } from "@haritha/shared/schemas";
import { validate } from "../../core/middleware/validate.js";
import { requireAdmin, requireAuth } from "../auth/auth.middleware.js";
import { listOrders, placeOrder, updateStatus, userOrders } from "./order.controller.js";
import { verifyOrder } from "./payment.js";

export const orderRouter = Router();

orderRouter.post("/place", requireAuth, validate(placeOrderSchema), placeOrder);
// Payment confirmation: unchanged (payments are out of scope for now)
orderRouter.post("/verify", verifyOrder);
orderRouter.post("/userorders", requireAuth, userOrders);
orderRouter.get("/list", requireAuth, requireAdmin, listOrders);
orderRouter.post("/status", requireAuth, requireAdmin, validate(updateStatusSchema), updateStatus);
