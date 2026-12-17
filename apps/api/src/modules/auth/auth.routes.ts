import { Router } from "express";
import { loginSchema, registerSchema } from "@haritha/shared/schemas";
import { authLimiter, refreshLimiter } from "../../core/middleware/rateLimit.js";
import { validate } from "../../core/middleware/validate.js";
import { loginUser, logoutUser, refreshSession, registerUser } from "./auth.controller.js";

export const authRouter = Router();

authRouter.post("/register", authLimiter, validate(registerSchema), registerUser);
authRouter.post("/login", authLimiter, validate(loginSchema), loginUser);
authRouter.post("/refresh", refreshLimiter, refreshSession);
authRouter.post("/logout", logoutUser);
