import { z } from "zod";
import { ORDER_STATUSES } from "./constants.js";

// Request body rules for every endpoint. Fields not listed are dropped.
// The same rules can be used in forms on the storefront and admin panel.

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

const email = z.string().trim().toLowerCase().pipe(z.email("Please enter a valid email"));

const shortText = (label: string, max = 100) =>
  z.string().trim().min(1, `Please enter ${label}`).max(max, `${label} is too long`);

// ---- users ----
export const registerSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(60, "Name is too long"),
  email,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Please enter your password").max(128, "Password is too long"),
});

// ---- cart ----
export const cartItemSchema = z.object({
  itemId: objectId,
});

/** Sets an item's quantity directly; 0 removes it */
export const setCartItemSchema = z.object({
  itemId: objectId,
  quantity: z.number().int().min(0, "Invalid quantity").max(100, "Invalid quantity"),
});

// ---- orders ----
export const addressSchema = z.object({
  firstName: shortText("your first name", 60),
  lastName: shortText("your last name", 60),
  email,
  street: shortText("the street", 200),
  city: shortText("the city"),
  state: shortText("the state/province"),
  zipcode: shortText("the zip code", 20),
  country: shortText("the country", 60),
  phone: z.string().trim().max(30, "Phone number is too long").optional().default(""),
});

/** An address saved on the account (for the address book at checkout) */
export const savedAddressSchema = addressSchema.extend({
  label: z.string().trim().max(40, "Label is too long").optional().default(""),
  isDefault: z.boolean().optional().default(false),
});

export const placeOrderSchema = z.object({
  items: z
    .array(
      z.object({
        _id: objectId,
        quantity: z.number().int().min(1, "Invalid quantity").max(100, "Invalid quantity"),
      }),
    )
    .min(1, "Your cart is empty")
    .max(50, "Too many different items in one order"),
  address: addressSchema,
});

export const updateStatusSchema = z.object({
  orderId: objectId,
  status: z.enum(ORDER_STATUSES, "Invalid order status"),
});

// ---- plants ----
const plantFields = {
  name: shortText("the plant name"),
  description: shortText("a description", 1000),
  // the API checks that the category exists
  category: shortText("a category", 60),
};
const price = z.coerce
  .number("Price must be a number")
  .positive("Price must be greater than 0")
  .max(1_000_000, "Price is too high");

const stock = z
  .number("Stock must be a number")
  .int("Stock must be a whole number")
  .min(0, "Stock cannot be negative")
  .max(100_000, "Stock is too high");

// Sent as multipart form data, so every value arrives as a string.
export const addPlantSchema = z.object({
  ...plantFields,
  price,
  /** Optional: empty or missing = stock is not tracked */
  stock: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : Number(v)),
    stock.optional(),
  ),
});

/** Admin edit of a plant (JSON). Only the fields sent are changed. */
export const updatePlantSchema = z
  .object({
    ...plantFields,
    price,
    /** null = stock is not tracked */
    stock: stock.nullable(),
    isActive: z.boolean(),
  })
  .partial();

// ---- settings ----
/** Admin edit of the store settings */
export const updateSettingsSchema = z.object({
  deliveryFeeLkr: z
    .number("Delivery fee must be a number")
    .int("Delivery fee must be whole rupees")
    .min(0, "Delivery fee cannot be negative")
    .max(100_000, "Delivery fee is too high"),
});

// ---- categories ----
export const categoryInputSchema = z.object({
  name: shortText("the category name", 60),
  sortOrder: z.number().int().min(0).max(1000).optional(),
  isActive: z.boolean().optional(),
});

export const updateCategorySchema = categoryInputSchema.partial();

export const removePlantSchema = z.object({
  id: objectId,
});

// ---- inferred types ----
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CartItemInput = z.infer<typeof cartItemSchema>;
export type SetCartItemInput = z.infer<typeof setCartItemSchema>;
export type Address = z.infer<typeof addressSchema>;
export type SavedAddressInput = z.infer<typeof savedAddressSchema>;
export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;
export type AddPlantInput = z.infer<typeof addPlantSchema>;
export type RemovePlantInput = z.infer<typeof removePlantSchema>;
export type UpdatePlantInput = z.infer<typeof updatePlantSchema>;
export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
