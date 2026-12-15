import mongoose from "mongoose";

// One row per logged-in browser session. Only a SHA-256 hash of the token is
// stored, so a database leak does not expose usable tokens. MongoDB deletes
// expired rows automatically (TTL index on expiresAt).
const refreshTokenSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    client: { type: String, enum: ["web", "admin"], required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const refreshTokenModel =
  mongoose.models.refreshToken || mongoose.model("refreshToken", refreshTokenSchema);
export default refreshTokenModel;
