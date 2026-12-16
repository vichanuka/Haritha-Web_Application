import bcrypt from "bcrypt";
import type { Request } from "express";
import type { HydratedDocument } from "mongoose";
import type { LoginInput, PublicUser, RegisterInput } from "@haritha/shared";
import { HttpError } from "../../core/errors.js";
import { UserModel, type User } from "../users/user.model.js";
import type { AuthClient } from "./refreshToken.model.js";
import { findRefreshToken } from "./tokens.js";

export type UserDocument = HydratedDocument<User>;

// One message for "no such user" and "wrong password", so the login form
// cannot be used to find out which emails are registered.
const INVALID_LOGIN = "Invalid email or password";

export const toPublicUser = (user: User): PublicUser => ({
  name: user.name,
  email: user.email,
  role: user.role,
});

export const login = async (
  { email, password }: LoginInput,
  client: AuthClient,
): Promise<UserDocument> => {
  const user = await UserModel.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new HttpError(401, INVALID_LOGIN);
  }
  if (client === "admin" && user.role !== "admin") {
    throw new HttpError(403, "This account does not have admin access");
  }
  return user;
};

export const register = async ({ name, email, password }: RegisterInput): Promise<UserDocument> => {
  if (await UserModel.exists({ email })) {
    throw new HttpError(409, "An account with this email already exists");
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  return UserModel.create({ name, email, password: hashedPassword });
};

/**
 * Validates the refresh cookie and consumes it (it can be used only once).
 * Returns the user to start a new session for, or null if the session is invalid.
 */
export const consumeRefreshToken = async (
  req: Request,
  client: AuthClient,
): Promise<UserDocument | null> => {
  const stored = await findRefreshToken(req, client);
  if (!stored) return null;
  await stored.deleteOne();
  const user = await UserModel.findById(stored.userId);
  if (!user || (client === "admin" && user.role !== "admin")) return null;
  return user;
};

export const revokeRefreshToken = async (req: Request, client: AuthClient): Promise<void> => {
  const stored = await findRefreshToken(req, client);
  if (stored) await stored.deleteOne();
};
