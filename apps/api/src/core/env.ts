import { z } from "zod";

// Validates the environment once at startup. If anything is missing or invalid
// the server stops with a clear list of problems instead of failing later.

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGO_URI: z.string().min(1, "is required"),
  JWT_SECRET: z.string().min(32, "must be at least 32 characters long"),
  STRIPE_SECRET_KEY: z.string().min(1, "is required"),
  // LKR per 1 USD, used to convert rupee prices for the Stripe charge
  LKR_PER_USD: z.coerce.number("must be a number, e.g. 300").positive("must be a positive number"),
  FRONTEND_URL: z.string().default("http://localhost:5173"),
  // Browser origins allowed to call the API (storefront and admin panel), comma separated
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:5173,http://localhost:5174")
    .transform((v) =>
      v
        .split(",")
        .map((o) => o.trim())
        .filter(Boolean),
    ),
  // "none" is needed only when the frontend and API are on different sites
  COOKIE_SAMESITE: z
    .string()
    .default("lax")
    .transform((v) => v.toLowerCase())
    .pipe(z.enum(["lax", "strict", "none"], "must be lax, strict or none")),
  // Number of proxies in front of the API (e.g. 1 on Render/Railway)
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  // Optional: fatal, error, warn, info, debug, trace or silent (default depends on NODE_ENV)
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).optional(),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment configuration:");
  for (const issue of parsed.error.issues) {
    console.error(`  ${issue.path.join(".")} ${issue.message}`);
  }
  console.error("Copy .env.example to .env and fill in the values.");
  process.exit(1);
}

export const env = {
  ...parsed.data,
  isProduction: parsed.data.NODE_ENV === "production",
};
export type Env = typeof env;
