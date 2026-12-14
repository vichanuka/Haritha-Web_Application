// Validates required environment variables at startup so the server
// fails fast with a clear message instead of breaking at runtime.
const required = ["MONGO_URI", "JWT_SECRET", "STRIPE_SECRET_KEY", "LKR_PER_USD"];

const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(`Missing required environment variables: ${missing.join(", ")}`);
  console.error("Copy .env.example to .env and fill in the values.");
  process.exit(1);
}

if (process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET must be at least 32 characters long.");
  process.exit(1);
}

const lkrPerUsd = Number(process.env.LKR_PER_USD);
if (!Number.isFinite(lkrPerUsd) || lkrPerUsd <= 0) {
  console.error("LKR_PER_USD must be a positive number, e.g. LKR_PER_USD=300");
  process.exit(1);
}

export const env = {
  LKR_PER_USD: lkrPerUsd,
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:5173",
  PORT: Number(process.env.PORT) || 4000,
};
