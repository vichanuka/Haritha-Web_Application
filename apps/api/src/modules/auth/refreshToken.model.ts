import mongoose, { Schema, type Model, type Types } from "mongoose";

export type AuthClient = "web" | "admin";

/**
 * One document per logged-in browser session. Only a SHA-256 hash of the token
 * is stored, so a database leak does not expose usable tokens. MongoDB deletes
 * expired documents automatically (TTL index on expiresAt).
 */
export interface RefreshToken {
  userId: Types.ObjectId;
  tokenHash: string;
  client: AuthClient;
  expiresAt: Date;
}

const refreshTokenSchema = new Schema<RefreshToken>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "user", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    client: { type: String, enum: ["web", "admin"], required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RefreshTokenModel: Model<RefreshToken> =
  (mongoose.models.refreshToken as Model<RefreshToken> | undefined) ??
  mongoose.model<RefreshToken>("refreshToken", refreshTokenSchema);
