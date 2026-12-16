import mongoose, { Schema, type Model } from "mongoose";
import { USER_ROLES, type UserRole } from "@haritha/shared/constants";
import type { CartData } from "@haritha/shared/types";

export interface User {
  name: string;
  email: string;
  /** bcrypt hash, never the plain password */
  password: string;
  /** "customer" for shoppers, "admin" for the admin panel. Promote with: npm run make-admin -- <email> */
  role: UserRole;
  /** plant id -> quantity */
  cartData: CartData;
  createdAt?: Date;
  updatedAt?: Date;
}

const userSchema = new Schema<User>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: USER_ROLES, default: "customer" },
    cartData: { type: Schema.Types.Mixed, default: {} },
  },
  { minimize: false, timestamps: true },
);

export const UserModel: Model<User> =
  (mongoose.models.user as Model<User> | undefined) ?? mongoose.model<User>("user", userSchema);
