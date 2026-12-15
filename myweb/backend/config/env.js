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

const cookieSameSite = (process.env.COOKIE_SAMESITE || "lax").toLowerCase();
if (!["lax", "strict", "none"].includes(cookieSameSite)) {
  console.error("COOKIE_SAMESITE must be lax, strict or none");
  process.exit(1);
}

const NODE_ENV = process.env.NODE_ENV || "development";

export const env = {
  NODE_ENV,
  isProduction: NODE_ENV === "production",
  LKR_PER_USD: lkrPerUsd,
  // Browser origins allowed to call the API (storefront and admin panel)
  CORS_ORIGINS: (process.env.CORS_ORIGINS || "http://localhost:5173,http://localhost:5174")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
  // "none" is needed only when the frontend and API are on different sites
  COOKIE_SAMESITE: cookieSameSite,
  // Number of proxies in front of the API (e.g. 1 on Render/Railway), for correct client IPs
  TRUST_PROXY: Number(process.env.TRUST_PROXY) || 0,
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:5173",
  PORT: Number(process.env.PORT) || 4000,
};
