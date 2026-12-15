import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";

// Slows down password guessing: at most 20 login/register attempts per
// 15 minutes from one IP address.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === "test" ? 1000 : 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Please wait 15 minutes and try again." },
});
