import { env } from "../config/env.js";

// Prices in the shop are in Sri Lankan rupees (LKR).
// The Stripe account settles in US dollars, so amounts are converted here,
// in one place, before they are sent to Stripe.

// The delivery fee is shared with the storefront
export { DELIVERY_FEE_LKR } from "@haritha/shared";

// Stripe rejects payments below USD 0.50.
export const STRIPE_MIN_USD_CENTS = 50;

// Converts a rupee amount to US cents (Stripe uses the smallest currency unit).
// Example with LKR_PER_USD=300: Rs 120 -> 0.40 USD -> 40 cents.
export const lkrToUsdCents = (lkr) => Math.max(1, Math.round((lkr / env.LKR_PER_USD) * 100));
