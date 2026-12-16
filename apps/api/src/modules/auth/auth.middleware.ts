import type { RequestHandler } from "express";
import { verifyAccessToken } from "./tokens.js";

/** Requires a valid access token ("Authorization: Bearer <token>"). Sets req.user. */
export const requireAuth: RequestHandler = (req, res, next) => {
  const [scheme, token] = (req.get("authorization") ?? "").split(" ");
  if (scheme !== "Bearer" || !token) {
    res.status(401).json({ success: false, message: "Please log in" });
    return;
  }
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.id, role: payload.role };
    next();
  } catch {
    res
      .status(401)
      .json({ success: false, message: "Your session has expired, please log in again" });
  }
};

/** Use after requireAuth: only admins may continue. */
export const requireAdmin: RequestHandler = (req, res, next) => {
  if (req.user?.role !== "admin") {
    res.status(403).json({ success: false, message: "Admin access required" });
    return;
  }
  next();
};
