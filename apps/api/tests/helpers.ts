import bcrypt from "bcrypt";
import request from "supertest";
import { PLANT_CATEGORIES, type UserRole } from "@haritha/shared/constants";
import app from "../src/app.js";
import { UserModel as userModel } from "../src/modules/users/user.model.js";
import { PlantModel as plantModel, type Plant } from "../src/modules/catalog/plant.model.js";
import { CategoryModel } from "../src/modules/catalog/category.model.js";
import { slugify } from "../src/core/slug.js";

/** The standard categories (new plants must use an existing one) */
export const createCategories = () =>
  CategoryModel.create(
    PLANT_CATEGORIES.map((name, sortOrder) => ({ name, slug: slugify(name), sortOrder })),
  );

export const PASSWORD = "correct-horse-battery";

export const createUser = async ({
  role = "customer",
  email,
}: { role?: UserRole; email?: string } = {}) => {
  const user = await userModel.create({
    name: role === "admin" ? "Admin" : "Customer",
    email: email || `${role}-${Math.random().toString(36).slice(2)}@example.com`,
    password: await bcrypt.hash(PASSWORD, 4),
    role,
  });
  return user;
};

// Logs in and returns { token, agent } (the agent keeps the refresh cookie).
export const loginAs = async (role: UserRole = "customer") => {
  const user = await createUser({ role });
  const agent = request.agent(app);
  const res = await agent
    .post("/api/v1/user/login")
    .set("X-Client", role === "admin" ? "admin" : "web")
    .send({ email: user.email, password: PASSWORD });
  if (res.status !== 200) throw new Error(`login failed: ${res.status} ${res.body.message}`);
  return { user, token: res.body.token, agent };
};

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

export const createPlant = (overrides: Partial<Plant> = {}) =>
  plantModel.create({
    name: "Mango",
    description: "Sweet tropical fruit",
    price: 120,
    image: "seed-plant_1.png",
    category: "Fruit Plants(Local)",
    ...overrides,
  });

export const address = {
  firstName: "Test",
  lastName: "User",
  email: "test@example.com",
  street: "1 Main St",
  city: "Colombo",
  state: "Western",
  zipcode: "00100",
  country: "Sri Lanka",
  phone: "+94 77 000 0000",
};
