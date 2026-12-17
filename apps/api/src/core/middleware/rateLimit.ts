import { rateLimit } from "express-rate-limit";
import { env } from "../env.js";

// Slows down password guessing: at most 20 login/register attempts per
// 15 minutes from one IP address.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === "test" ? 1000 : 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Please wait 15 minutes and try again." },
});

// Session refresh runs on every page load of the storefront and admin panel,
// so it gets its own, larger budget: otherwise a few reloads (or several
// people behind one IP) would use up the login limit and sign everyone out.
// Refresh tokens are long random values, so guessing them is not a concern.
export const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === "test" ? 1000 : 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, message: "Too many requests. Please wait a few minutes." },
});
