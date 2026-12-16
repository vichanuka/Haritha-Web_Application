import type { Request, RequestHandler, Response } from "express";
import type { SessionResponse } from "@haritha/shared";
import * as auth from "./auth.service.js";
import type { AuthClient } from "./refreshToken.model.js";
import { clearRefreshCookie, clientOf, issueRefreshToken, signAccessToken } from "./tokens.js";

/** Sends a new access token and sets a new refresh cookie. */
const startSession = async (
  res: Response,
  user: auth.UserDocument,
  client: AuthClient,
  status = 200,
): Promise<void> => {
  await issueRefreshToken(res, user._id, client);
  const body: SessionResponse = {
    success: true,
    token: signAccessToken(user),
    user: auth.toPublicUser(user),
  };
  res.status(status).json(body);
};

export const loginUser: RequestHandler = async (req, res) => {
  const client = clientOf(req);
  const user = await auth.login(req.body, client);
  await startSession(res, user, client);
};

export const registerUser: RequestHandler = async (req, res) => {
  const user = await auth.register(req.body);
  await startSession(res, user, "web", 201);
};

/**
 * Exchanges the refresh cookie for a new access token. The refresh token is
 * rotated (old one deleted, new one issued) so a stolen cookie works only once.
 */
export const refreshSession: RequestHandler = async (req: Request, res: Response) => {
  const client = clientOf(req);
  const user = await auth.consumeRefreshToken(req, client);
  if (!user) {
    clearRefreshCookie(res, client);
    res.status(401).json({ success: false, message: "Please log in" });
    return;
  }
  await startSession(res, user, client);
};

export const logoutUser: RequestHandler = async (req, res) => {
  const client = clientOf(req);
  await auth.revokeRefreshToken(req, client);
  clearRefreshCookie(res, client);
  res.json({ success: true, message: "Logged out" });
};
