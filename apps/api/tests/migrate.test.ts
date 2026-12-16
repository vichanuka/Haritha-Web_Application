import { describe, it, expect, beforeEach } from "vitest";
import mongoose from "mongoose";
import { runMigrations } from "../src/migrations/index.js";
import { address } from "./helpers.js";

const db = () => mongoose.connection.db!;
const col = (name: string) => db().collection(name);
const snapshot = async () => ({
  plants: await col("plants").find().sort({ _id: 1 }).toArray(),
  orders: await col("orders").find().sort({ _id: 1 }).toArray(),
  users: await col("users").find().sort({ _id: 1 }).toArray(),
  categories: await col("categories").find().sort({ _id: 1 }).toArray(),
  settings: await col("settings").find().toArray(),
});

// Documents as the old version of the app saved them
const oldDate = new Date("2025-01-10T10:00:00Z");
beforeEach(async () => {
  await col("plants").insertMany([
    { name: "Gotukola", description: "d", price: 50, image: "a.png", category: "Herbs" },
    { name: "Gotukola", description: "d", price: 60, image: "b.png", category: "Herbs" },
    { name: "Odd One", description: "d", price: 10, image: "c.png", category: "Legacy Category" },
  ]);
  await col("orders").insertMany([
    {
      userId: "u1",
      amount: 390,
      address,
      status: "Delivered",
      date: new Date("2025-02-01"),
      payment: true,
      items: [{ name: "Mango", price: 120, quantity: 2 }],
    },
    {
      userId: "u1",
      amount: 195,
      address,
      status: "Order Processing",
      date: oldDate,
      payment: false,
      items: [{ name: "Guava", price: "45", quantity: 1 }],
    },
  ]);
  await col("users").insertOne({
    name: "Old",
    email: "old@example.com",
    password: "x",
    cartData: {},
  });
});

describe("migrations", () => {
  it("changes nothing in a dry run", async () => {
    const before = await snapshot();
    const lines: string[] = [];
    await runMigrations(db(), false, (l) => lines.push(l));
    expect(await snapshot()).toEqual(before);
    expect(await col("migrations").countDocuments()).toBe(0);
    expect(lines.join("\n")).toMatch(/3 plants need a slug/);
    expect(lines.join("\n")).toMatch(/2 orders need an order number/);
  });

  it("brings old documents up to the current model", async () => {
    await runMigrations(db(), true);

    const categories = await col("categories").find().toArray();
    expect(categories.map((c) => c.name)).toContain("Legacy Category");
    expect(categories.find((c) => c.name === "Fruit Plants(Local)")?.slug).toBe(
      "fruit-plants-local",
    );

    const plants = await col("plants").find().sort({ _id: 1 }).toArray();
    expect(plants.map((p) => p.slug)).toEqual(["gotukola", "gotukola-2", "odd-one"]);
    expect(plants[0]).toMatchObject({ images: ["a.png"], stock: null, isActive: true });
    expect(plants[0]!.createdAt).toBeInstanceOf(Date);

    // Numbered oldest first
    const orders = await col("orders").find().sort({ date: 1 }).toArray();
    expect(orders.map((o) => o.orderNumber)).toEqual(["HEP-000001", "HEP-000002"]);
    expect(orders[0]).toMatchObject({ subtotal: 45, deliveryFee: 150 });
    expect(orders[1]).toMatchObject({ subtotal: 240, deliveryFee: 150 });
    expect(orders[1]!.statusHistory).toEqual([{ status: "Delivered", at: new Date("2025-02-01") }]);
    expect(orders[0]!.createdAt).toEqual(oldDate);

    const user = await col("users").findOne();
    expect(user).toMatchObject({ addresses: [] });
    expect(user!.createdAt).toBeInstanceOf(Date);

    expect(await col("settings").findOne()).toMatchObject({ _id: "store", deliveryFeeLkr: 150 });
    expect(await col("migrations").countDocuments()).toBe(6);
  });

  it("is safe to run again", async () => {
    await runMigrations(db(), true);
    const first = await snapshot();
    await runMigrations(db(), true);
    expect(await snapshot()).toEqual(first);
    // New orders continue the sequence
    expect((await col("counters").findOne({ _id: "order" as never }))?.seq).toBe(2);
  });
});
