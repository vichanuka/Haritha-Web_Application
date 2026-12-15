import { verifyAccessToken } from "../utils/tokens.js";

// Requires a valid access token ("Authorization: Bearer <token>").
// Sets req.user = { id, role }.
const authMiddleware = (req, res, next) => {
  const header = req.get("authorization") || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ success: false, message: "Please log in" });
  }
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.id, role: payload.role };
    next();
  } catch {
    res.status(401).json({ success: false, message: "Your session has expired, please log in again" });
  }
};

// Use after authMiddleware: only admins may continue.
export const requireAdmin = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ success: false, message: "Admin access required" });
  }
  next();
};

export default authMiddleware;
