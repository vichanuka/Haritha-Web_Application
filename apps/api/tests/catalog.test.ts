import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { slugify } from "../src/core/slug.js";
import fs from "fs";
import path from "path";
import { CategoryModel } from "../src/modules/catalog/category.model.js";
import { PlantModel } from "../src/modules/catalog/plant.model.js";
import { address, bearer, createCategories, createPlant, loginAs } from "./helpers.js";

describe("slugify", () => {
  it("makes url-safe slugs", () => {
    expect(slugify("Fruit Plants(Local)")).toBe("fruit-plants-local");
    expect(slugify("  Café  Rosé!! ")).toBe("cafe-rose");
    expect(slugify("!!!")).toBe("item");
  });
});

describe("categories", () => {
  it("lists active categories in menu order", async () => {
    await CategoryModel.create([
      { name: "Flowering Plants", slug: "flowering-plants", sortOrder: 2 },
      { name: "Fruit Plants(Local)", slug: "fruit-plants-local", sortOrder: 1 },
      { name: "Old", slug: "old", sortOrder: 0, isActive: false },
    ]);
    const res = await request(app).get("/api/v1/category/list");
    expect(res.status).toBe(200);
    expect(res.body.data.map((c: { slug: string }) => c.slug)).toEqual([
      "fruit-plants-local",
      "flowering-plants",
    ]);
  });
});

describe("plants", () => {
  beforeEach(async () => {
    await createCategories();
  });

  it("gives a new plant a unique slug and its image list", async () => {
    const { token } = await loginAs("admin");
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64",
    );
    const add = () =>
      request(app)
        .post("/api/v1/plant/add")
        .set(bearer(token))
        .field("name", "Mango Tree")
        .field("description", "Sweet")
        .field("price", "120")
        .field("category", "Fruit Plants(Local)")
        .attach("image", png, { filename: "m.png", contentType: "image/png" });
    expect((await add()).status).toBe(201);
    expect((await add()).status).toBe(201);
    const plants = await PlantModel.find().sort({ _id: 1 });
    expect(plants.map((p) => p.slug)).toEqual(["mango-tree", "mango-tree-2"]);
    expect(plants[0]!.images).toEqual([plants[0]!.image]);
    expect(plants[0]!.isActive).toBe(true);
    expect(plants[0]!.stock).toBeNull();
    for (const p of plants) fs.unlinkSync(path.join("uploads", p.image));
  });

  it("takes an optional stock and returns the new plant", async () => {
    const { token } = await loginAs("admin");
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64",
    );
    const add = (stock: string) =>
      request(app)
        .post("/api/v1/plant/add")
        .set(bearer(token))
        .field("name", "Rose")
        .field("description", "Red")
        .field("price", "450")
        .field("category", "Flowering Plants")
        .field("stock", stock)
        .attach("image", png, { filename: "r.png", contentType: "image/png" });
    const counted = await add("7");
    expect(counted.status).toBe(201);
    expect(counted.body.data).toMatchObject({ name: "Rose", stock: 7, slug: "rose" });
    const untracked = await add("");
    expect(untracked.body.data.stock).toBeNull();
    expect((await add("-2")).status).toBe(400);
    for (const p of await PlantModel.find()) fs.unlinkSync(path.join("uploads", p.image));
  });

  it("hides inactive plants from the list and from checkout", async () => {
    const { token } = await loginAs();
    await createPlant({ name: "Shown" });
    const hidden = await createPlant({ name: "Hidden", isActive: false });
    const list = await request(app).get("/api/v1/plant/list");
    expect(list.body.data.map((p: { name: string }) => p.name)).toEqual(["Shown"]);

    const order = await request(app)
      .post("/api/v1/order/place")
      .set(bearer(token))
      .send({ address, items: [{ _id: hidden._id.toString(), quantity: 1 }] });
    expect(order.status).toBe(400);
  });

  it("treats plants saved before isActive existed as active", async () => {
    await PlantModel.collection.insertOne({
      name: "Legacy",
      description: "d",
      price: 10,
      image: "x.png",
      category: "Fruit Plants(Local)",
    });
    const list = await request(app).get("/api/v1/plant/list");
    expect(list.body.data).toHaveLength(1);
  });
});
