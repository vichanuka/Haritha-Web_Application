import type { Address, SavedAddressInput } from "./schemas.js";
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

export interface OrderStatusChange {
  status: OrderStatus;
  at: string;
}

export interface Order {
  _id: string;
  /** e.g. HEP-000123; set for every order once the migration has run */
  orderNumber?: string;
  userId: string;
  items: OrderItem[];
  subtotal?: number;
  deliveryFee?: number;
  amount: number;
  address: Address;
  status: OrderStatus;
  statusHistory: OrderStatusChange[];
  date: string;
  payment: boolean;
  exchangeRate?: number;
  chargedUsd?: number;
  createdAt?: string;
  updatedAt?: string;
}

/** Public store settings */
export interface StoreSettings {
  deliveryFeeLkr: number;
}

/** An address from the account's address book */
export interface SavedAddress extends SavedAddressInput {
  _id: string;
}

/** Cart: plant id -> quantity */
export type CartData = Record<string, number>;
