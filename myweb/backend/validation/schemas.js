import { z } from "zod";

// Request body rules for every endpoint. Fields not listed here are dropped.

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const PLANT_CATEGORIES = [
  "Fruit Plants(Local)",
  "Vegetable Plants(Local)",
  "Herb Plants(Local)",
  "Flowering Plants",
  "Ornamental Plants",
  "Seedlings and Seeds",
  "Medicinal Plants",
  "Aquatic Plants",
];

export const ORDER_STATUSES = ["Order Processing", "Out for Delivery", "Delivered"];

const email = z.string().trim().toLowerCase().pipe(z.email("Please enter a valid email"));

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

// ---- orders ----
const shortText = (label, max = 100) =>
  z.string().trim().min(1, `Please enter ${label}`).max(max, `${label} is too long`);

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
// Sent as multipart form data, so every value arrives as a string.
export const addPlantSchema = z.object({
  name: shortText("the plant name"),
  description: shortText("a description", 1000),
  price: z.coerce
    .number("Price must be a number")
    .positive("Price must be greater than 0")
    .max(1_000_000, "Price is too high"),
  category: z.enum(PLANT_CATEGORIES, "Invalid category"),
});

export const removePlantSchema = z.object({
  id: objectId,
});
