import crypto from "crypto";
import type { CookieOptions, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { Types } from "mongoose";
import type { UserRole } from "@haritha/shared/constants";
import { env } from "../../core/env.js";
import { RefreshTokenModel, type AuthClient } from "./refreshToken.model.js";

// Login uses two tokens:
// - access token: short-lived JWT (15 min), kept in browser memory, sent as
//   "Authorization: Bearer <token>" on every API call.
// - refresh token: long-lived random string (30 days) in an httpOnly cookie that
//   JavaScript cannot read. It is only used to get a new access token.
// The storefront and admin panel use separate cookies so that logging in to one
// does not log you out of the other.

export const ACCESS_TOKEN_TTL = "15m";
const REFRESH_TOKEN_DAYS = 30;
const COOKIE_NAMES: Record<AuthClient, string> = { web: "haritha_rt", admin: "haritha_admin_rt" };

export interface AccessTokenPayload {
  id: string;
  role: UserRole;
}

export const signAccessToken = (user: { _id: Types.ObjectId | string; role: UserRole }): string =>
  jwt.sign(
    { id: user._id.toString(), role: user.role } satisfies AccessTokenPayload,
    env.JWT_SECRET,
    {
      expiresIn: ACCESS_TOKEN_TTL,
    },
  );

/** Throws if the token is invalid or expired. */
export const verifyAccessToken = (token: string): AccessTokenPayload =>
  jwt.verify(token, env.JWT_SECRET) as AccessTokenPayload;

const hash = (token: string): string => crypto.createHash("sha256").update(token).digest("hex");

/** The X-Client header says which app is calling: "admin" or "web" (default). */
export const clientOf = (req: Request): AuthClient =>
  req.get("x-client") === "admin" ? "admin" : "web";

const cookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.isProduction || env.COOKIE_SAMESITE === "none",
  sameSite: env.COOKIE_SAMESITE,
  path: "/api/v1/user",
});

export const issueRefreshToken = async (
  res: Response,
  userId: Types.ObjectId,
  client: AuthClient,
): Promise<void> => {
  const token = crypto.randomBytes(48).toString("hex");
  const maxAge = REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000;
  await RefreshTokenModel.create({
    userId,
    tokenHash: hash(token),
    client,
    expiresAt: new Date(Date.now() + maxAge),
  });
  res.cookie(COOKIE_NAMES[client], token, { ...cookieOptions(), maxAge });
};

/** The stored session for the request's refresh cookie, or null. */
export const findRefreshToken = async (req: Request, client: AuthClient) => {
  const token: unknown = req.cookies?.[COOKIE_NAMES[client]];
  if (typeof token !== "string" || !token) return null;
  const stored = await RefreshTokenModel.findOne({ tokenHash: hash(token), client });
  if (!stored || stored.expiresAt < new Date()) return null;
  return stored;
};

export const clearRefreshCookie = (res: Response, client: AuthClient): void => {
  res.clearCookie(COOKIE_NAMES[client], cookieOptions());
};
