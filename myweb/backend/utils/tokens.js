import crypto from "crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import refreshTokenModel from "../models/refreshTokenModel.js";

// Login uses two tokens:
// - access token: short-lived JWT (15 min), kept in browser memory, sent as
//   "Authorization: Bearer <token>" on every API call.
// - refresh token: long-lived random string (30 days) in an httpOnly cookie that
//   JavaScript cannot read. It is only used to get a new access token.
// The storefront and admin panel use separate cookies so that logging in to one
// does not log you out of the other.

export const ACCESS_TOKEN_TTL = "15m";
const REFRESH_TOKEN_DAYS = 30;
const COOKIE_NAMES = { web: "haritha_rt", admin: "haritha_admin_rt" };

export const signAccessToken = (user) =>
  jwt.sign({ id: user._id.toString(), role: user.role }, env.JWT_SECRET, {
    expiresIn: ACCESS_TOKEN_TTL,
  });

export const verifyAccessToken = (token) => jwt.verify(token, env.JWT_SECRET);

const hash = (token) => crypto.createHash("sha256").update(token).digest("hex");

// The X-Client header says which app is calling: "admin" or "web" (default).
export const clientOf = (req) => (req.get("x-client") === "admin" ? "admin" : "web");

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.isProduction || env.COOKIE_SAMESITE === "none",
  sameSite: env.COOKIE_SAMESITE,
  path: "/api/user",
});

export const issueRefreshToken = async (res, userId, client) => {
  const token = crypto.randomBytes(48).toString("hex");
  const maxAge = REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000;
  await refreshTokenModel.create({
    userId,
    tokenHash: hash(token),
    client,
    expiresAt: new Date(Date.now() + maxAge),
  });
  res.cookie(COOKIE_NAMES[client], token, { ...cookieOptions(), maxAge });
};

// Returns the stored session for the request's cookie, or null.
export const findRefreshToken = async (req, client) => {
  const token = req.cookies?.[COOKIE_NAMES[client]];
  if (!token) return null;
  const stored = await refreshTokenModel.findOne({ tokenHash: hash(token), client });
  if (!stored || stored.expiresAt < new Date()) return null;
  return stored;
};

export const clearRefreshCookie = (res, client) => {
  res.clearCookie(COOKIE_NAMES[client], cookieOptions());
};
