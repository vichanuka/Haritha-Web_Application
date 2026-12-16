import type { Address } from "./schemas.js";
import type { OrderStatus, PlantCategory, UserRole } from "./constants.js";

// Shapes returned by the API (JSON: ids and dates are strings).

export interface ApiSuccess {
  success: true;
  message?: string;
}
export interface ApiFailure {
  success: false;
  message: string;
  errors?: { field: string; message: string }[];
}

export interface PublicUser {
  name: string;
  email: string;
  role: UserRole;
}

export interface SessionResponse extends ApiSuccess {
  token: string;
  user: PublicUser;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export interface Plant {
  _id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: PlantCategory;
  /** Set for every plant once the migration has run */
  slug?: string;
  images: string[];
  /** null = not tracked */
  stock: number | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface OrderItem {
  _id: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
}

export interface Order {
  _id: string;
  userId: string;
  items: OrderItem[];
  amount: number;
  address: Address;
  status: OrderStatus;
  date: string;
  payment: boolean;
  exchangeRate?: number;
  chargedUsd?: number;
}

/** Public store settings */
export interface StoreSettings {
  deliveryFeeLkr: number;
}

/** Cart: plant id -> quantity */
export type CartData = Record<string, number>;
