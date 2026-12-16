import mongoose, { Schema, type Model, type Types } from "mongoose";
import { USER_ROLES, type UserRole } from "@haritha/shared/constants";
import type { SavedAddressInput } from "@haritha/shared/schemas";
import type { CartData } from "@haritha/shared/types";

/** A delivery address kept on the account for faster checkout */
export interface SavedAddress extends SavedAddressInput {
  _id: Types.ObjectId;
}

export interface User {
  name: string;
  email: string;
  /** bcrypt hash, never the plain password */
  password: string;
  /** "customer" for shoppers, "admin" for the admin panel. Promote with: npm run make-admin -- <email> */
  role: UserRole;
  /** plant id -> quantity */
  cartData: CartData;
  addresses: SavedAddress[];
  createdAt?: Date;
  updatedAt?: Date;
}

const savedAddressSchema = new Schema<SavedAddress>({
  label: { type: String, default: "" },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, required: true },
  street: { type: String, required: true },
  city: { type: String, required: true },
  state: { type: String, required: true },
  zipcode: { type: String, required: true },
  country: { type: String, required: true },
  phone: { type: String, default: "" },
  isDefault: { type: Boolean, default: false },
});

const userSchema = new Schema<User>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: USER_ROLES, default: "customer" },
    cartData: { type: Schema.Types.Mixed, default: {} },
    addresses: { type: [savedAddressSchema], default: [] },
  },
  { minimize: false, timestamps: true },
);

export const UserModel: Model<User> =
  (mongoose.models.user as Model<User> | undefined) ?? mongoose.model<User>("user", userSchema);
