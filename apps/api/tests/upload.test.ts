import { describe, it, expect, afterEach, beforeEach } from "vitest";
import fs from "fs";
import path from "path";
import request from "supertest";
import app from "../src/app.js";
import { PlantModel as plantModel } from "../src/modules/catalog/plant.model.js";
import { loginAs, bearer, createCategories } from "./helpers.js";

// A real 1x1 PNG
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

const uploadsBefore = new Set(fs.existsSync("uploads") ? fs.readdirSync("uploads") : []);
const newUploads = () => fs.readdirSync("uploads").filter((f) => !uploadsBefore.has(f));

beforeEach(async () => {
  await createCategories();
});

afterEach(() => {
  for (const f of newUploads()) fs.unlinkSync(path.join("uploads", f));
});

const addPlant = (
  token: string,
  file: Buffer,
  filename: string,
  contentType: string,
  fields: { name?: string; price?: string; category?: string } = {},
) =>
  request(app)
    .post("/api/v1/plant/add")
    .set(bearer(token))
    .field("name", fields.name ?? "Rose")
    .field("description", "A flower")
    .field("price", fields.price ?? "500")
    .field("category", fields.category ?? "Flowering Plants")
    .attach("image", file, { filename, contentType });

describe("plant image upload", () => {
  it("accepts a real PNG and saves it under a random name", async () => {
    const { token } = await loginAs("admin");
    const res = await addPlant(token, PNG, "../../evil name.png", "image/png");
    expect(res.status).toBe(201);
    const plant = (await plantModel.findOne({ name: "Rose" }))!;
    expect(plant.image).toMatch(/^[0-9a-f-]{36}\.png$/);
    expect(plant.price).toBe(500);
    expect(newUploads()).toEqual([plant.image]);
  });

  it("rejects a non-image disguised as a PNG and deletes the file", async () => {
    const { token } = await loginAs("admin");
    const res = await addPlant(
      token,
      Buffer.from("<script>alert(1)</script>"),
      "x.png",
      "image/png",
    );
    expect(res.status).toBe(400);
    expect(newUploads()).toEqual([]);
  });

  it("rejects other file types", async () => {
    const { token } = await loginAs("admin");
    const res = await addPlant(token, Buffer.from("<html></html>"), "page.html", "text/html");
    expect(res.status).toBe(400);
    expect(newUploads()).toEqual([]);
  });

  it("rejects images over 2 MB", async () => {
    const { token } = await loginAs("admin");
    const big = Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024 + 1)]);
    const res = await addPlant(token, big, "big.png", "image/png");
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/2 MB/);
  });

  it("rejects invalid fields and removes the uploaded file", async () => {
    const { token } = await loginAs("admin");
    const res = await addPlant(token, PNG, "ok.png", "image/png", { price: "-5" });
    expect(res.status).toBe(400);
    expect(newUploads()).toEqual([]);
    const badCategory = await addPlant(token, PNG, "ok.png", "image/png", { category: "Weeds" });
    expect(badCategory.status).toBe(400);
  });
});
