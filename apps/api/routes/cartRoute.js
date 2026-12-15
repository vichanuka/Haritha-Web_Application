import express from "express"
import { addToCart,removeFromCart,getCart } from "../controllers/cartController.js"
import authMiddleware from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { cartItemSchema } from "../validation/schemas.js";

const cartRouter = express.Router();

cartRouter.post("/add", authMiddleware, validate(cartItemSchema), addToCart)
cartRouter.post("/remove", authMiddleware, validate(cartItemSchema), removeFromCart)
cartRouter.post("/get", authMiddleware, getCart)

export default cartRouter;
