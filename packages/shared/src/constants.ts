// Values that the API, storefront and admin panel must agree on.

export const PLANT_CATEGORIES = [
  "Fruit Plants(Local)",
  "Vegetable Plants(Local)",
  "Herb Plants(Local)",
  "Flowering Plants",
  "Ornamental Plants",
  "Seedlings and Seeds",
  "Medicinal Plants",
  "Aquatic Plants",
] as const;
export type PlantCategory = (typeof PLANT_CATEGORIES)[number];

export const ORDER_STATUSES = ["Order Processing", "Out for Delivery", "Delivered"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const USER_ROLES = ["customer", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** Default delivery fee in Sri Lankan rupees. The live value is in the store settings (admin can change it). */
export const DELIVERY_FEE_LKR = 150;

/** Upload rules for plant images. */
export const IMAGE_MAX_BYTES = 2 * 1024 * 1024;
export const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
