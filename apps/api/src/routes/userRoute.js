import express from "express"
import { loginUser, registerUser, refreshSession, logoutUser } from "../controllers/userController.js"
import { validate } from "../core/middleware/validate.js";
import { authLimiter } from "../core/middleware/rateLimit.js";
import { loginSchema, registerSchema } from "@haritha/shared";

const userRouter = express.Router()

userRouter.post("/register", authLimiter, validate(registerSchema), registerUser)
userRouter.post("/login", authLimiter, validate(loginSchema), loginUser)
userRouter.post("/refresh", authLimiter, refreshSession)
userRouter.post("/logout", logoutUser)

export default userRouter;
