import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { CategoryModel } from "../src/modules/catalog/category.model.js";
import { PlantModel } from "../src/modules/catalog/plant.model.js";
import { address, bearer, createCategories, createPlant, loginAs } from "./helpers.js";

type Client = ReturnType<typeof request>;
type Call = (r: Client) => ReturnType<Client["get"]>;
const someId = "0".repeat(24);

const adminCalls: [string, Call][] = [
  ["GET /plant/admin/list", (r) => r.get("/api/v1/plant/admin/list")],
  ["PATCH /plant/:id", (r) => r.patch(`/api/v1/plant/${someId}`).send({ price: 10 })],
  ["GET /category/admin/list", (r) => r.get("/api/v1/category/admin/list")],
  ["POST /category", (r) => r.post("/api/v1/category").send({ name: "New" })],
  ["PATCH /category/:id", (r) => r.patch(`/api/v1/category/${someId}`).send({ name: "New" })],
  ["DELETE /category/:id", (r) => r.delete(`/api/v1/category/${someId}`)],
];

describe("admin catalog routes", () => {
  it.each(adminCalls)("%s needs an admin", async (_name, call) => {
    expect((await call(request(app))).status).toBe(401);
    const { token } = await loginAs("customer");
    expect((await call(request(app)).set(bearer(token))).status).toBe(403);
  });
});

describe("admin plants", () => {
  beforeEach(async () => {
    await createCategories();
  });

  it("lists hidden plants too", async () => {
    const { token } = await loginAs("admin");
    await createPlant({ name: "Shown" });
    await createPlant({ name: "Hidden", isActive: false });
    const res = await request(app).get("/api/v1/plant/admin/list").set(bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.data.map((p: { name: string }) => p.name).sort()).toEqual(["Hidden", "Shown"]);
    const pub = await request(app).get("/api/v1/plant/list");
    expect(pub.body.data.map((p: { name: string }) => p.name)).toEqual(["Shown"]);
  });

  it("updates price, stock, visibility and category, keeping the slug", async () => {
    const { token } = await loginAs("admin");
    const plant = await createPlant({ slug: "mango" });
    const res = await request(app).patch(`/api/v1/plant/${plant._id}`).set(bearer(token)).send({
      name: "Big Mango",
      price: 300,
      stock: 4,
      isActive: false,
      category: "Flowering Plants",
    });
    expect(res.status).toBe(200);
    const saved = await PlantModel.findById(plant._id).lean();
    expect(saved).toMatchObject({
      name: "Big Mango",
      slug: "mango",
      price: 300,
      stock: 4,
      isActive: false,
      category: "Flowering Plants",
    });
    // null switches stock tracking off again
    await request(app).patch(`/api/v1/plant/${plant._id}`).set(bearer(token)).send({ stock: null });
    expect((await PlantModel.findById(plant._id).lean())!.stock).toBeNull();
  });

  it("rejects bad edits", async () => {
    const { token } = await loginAs("admin");
    const plant = await createPlant();
    const patch = (body: object) =>
      request(app).patch(`/api/v1/plant/${plant._id}`).set(bearer(token)).send(body);
    expect((await patch({ category: "Weeds" })).status).toBe(400);
    expect((await patch({ stock: -1 })).status).toBe(400);
    expect((await patch({ price: 0 })).status).toBe(400);
    const missing = await request(app)
      .patch(`/api/v1/plant/${someId}`)
      .set(bearer(token))
      .send({ price: 5 });
    expect(missing.status).toBe(404);
  });
});

describe("admin categories", () => {
  it("adds, renames (moving its plants) and hides a category", async () => {
    const { token } = await loginAs("admin");
    await createCategories();
    const added = await request(app)
      .post("/api/v1/category")
      .set(bearer(token))
      .send({ name: "Bonsai" });
    expect(added.status).toBe(201);
    expect(added.body.data.slug).toBe("bonsai");
    const id = added.body.data._id;

    expect(
      (await request(app).post("/api/v1/category").set(bearer(token)).send({ name: "bonsai" }))
        .status,
    ).toBe(409);

    await createPlant({ category: "Bonsai" });
    const renamed = await request(app)
      .patch(`/api/v1/category/${id}`)
      .set(bearer(token))
      .send({ name: "Bonsai Trees", isActive: false });
    expect(renamed.status).toBe(200);
    expect((await PlantModel.findOne().lean())!.category).toBe("Bonsai Trees");
    expect((await CategoryModel.findById(id).lean())!.slug).toBe("bonsai");

    const list = await request(app).get("/api/v1/category/admin/list").set(bearer(token));
    const row = list.body.data.find((c: { _id: string }) => c._id === id);
    expect(row).toMatchObject({ name: "Bonsai Trees", isActive: false, plantCount: 1 });
    const pub = await request(app).get("/api/v1/category/list");
    expect(pub.body.data.some((c: { name: string }) => c.name === "Bonsai Trees")).toBe(false);
  });

  it("deletes only categories no plant uses", async () => {
    const { token } = await loginAs("admin");
    const [used, unused] = await CategoryModel.create([
      { name: "Used", slug: "used" },
      { name: "Unused", slug: "unused" },
    ]);
    await createPlant({ category: "Used" });
    const blocked = await request(app).delete(`/api/v1/category/${used!._id}`).set(bearer(token));
    expect(blocked.status).toBe(409);
    const ok = await request(app).delete(`/api/v1/category/${unused!._id}`).set(bearer(token));
    expect(ok.status).toBe(200);
    expect(await CategoryModel.countDocuments()).toBe(1);
  });
});

describe("stock at checkout", () => {
  it("refuses more than the stock left", async () => {
    const { token } = await loginAs("customer");
    const plant = await createPlant({ stock: 2 });
    const place = (quantity: number) =>
      request(app)
        .post("/api/v1/order/place")
        .set(bearer(token))
        .send({ address, items: [{ _id: plant._id.toString(), quantity }] });
    const res = await place(3);
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Only 2 Mango left in stock");
    await PlantModel.updateOne({ _id: plant._id }, { stock: 0 });
    expect((await place(1)).body.message).toBe("Mango is out of stock");
  });
});
