import express from "express"
import authMiddleware, { requireAdmin } from "../middleware/auth.js"
import { validate } from "../middleware/validate.js";
import { placeOrderSchema, updateStatusSchema } from "../validation/schemas.js";
import { placeOrder, verifyOrder,userOrders,listOrders,updateStatus } from "../controllers/orderController.js"

const orderRouter = express.Router();

orderRouter.post("/place", authMiddleware, validate(placeOrderSchema), placeOrder);
// Payment confirmation: unchanged for now (payments are out of scope of this milestone)
orderRouter.post("/verify",verifyOrder)
orderRouter.post("/userorders", authMiddleware, userOrders)
orderRouter.get("/list", authMiddleware, requireAdmin, listOrders)
orderRouter.post("/status", authMiddleware, requireAdmin, validate(updateStatusSchema), updateStatus)

export default orderRouter;
