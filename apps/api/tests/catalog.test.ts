import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { slugify } from "../src/core/slug.js";
import { CategoryModel } from "../src/modules/catalog/category.model.js";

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
    expect(res.body.data.map((c: { slug: string }) => c.slug)).toEqual(["fruit-plants-local", "flowering-plants"]);
  });
});
