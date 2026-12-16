import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { OrderModel as orderModel } from "../src/modules/orders/order.model.js";
import { PlantModel as plantModel } from "../src/modules/catalog/plant.model.js";
import { loginAs, bearer, createPlant, address } from "./helpers.js";

type Client = ReturnType<typeof request>;
type Call = (r: Client) => ReturnType<Client["get"]>;

// Admin-only endpoints and what each kind of caller gets
const adminCalls: [string, Call][] = [
  ["POST /api/plant/add", (r) => r.post("/api/v1/plant/add")],
  ["POST /api/plant/remove", (r) => r.post("/api/v1/plant/remove").send({ id: "0".repeat(24) })],
  ["GET /api/order/list", (r) => r.get("/api/v1/order/list")],
  [
    "POST /api/order/status",
    (r) => r.post("/api/v1/order/status").send({ orderId: "0".repeat(24), status: "Delivered" }),
  ],
];

describe("admin-only routes", () => {
  it.each(adminCalls)("%s returns 401 without a login", async (_name, call) => {
    const res = await call(request(app));
    expect(res.status).toBe(401);
  });

  it.each(adminCalls)("%s returns 403 for a customer", async (_name, call) => {
    const { token } = await loginAs("customer");
    const res = await call(request(app)).set(bearer(token));
    expect(res.status).toBe(403);
  });

  it("lets an admin list orders and update a status", async () => {
    const { token } = await loginAs("admin");
    const order = await orderModel.create({
      userId: "x",
      items: [{ name: "Mango", quantity: 1 }],
      amount: 270,
      address,
    });
    const list = await request(app).get("/api/v1/order/list").set(bearer(token));
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);

    const update = await request(app)
      .post("/api/v1/order/status")
      .set(bearer(token))
      .send({ orderId: order._id.toString(), status: "Out for Delivery" });
    expect(update.status).toBe(200);
    expect((await orderModel.findById(order._id))!.status).toBe("Out for Delivery");

    // The change is recorded once; setting the same status again adds nothing
    await request(app)
      .post("/api/v1/order/status")
      .set(bearer(token))
      .send({ orderId: order._id.toString(), status: "Out for Delivery" });
    const saved = (await orderModel.findById(order._id))!;
    expect(saved.statusHistory.map((h) => h.status)).toEqual(["Out for Delivery"]);
  });

  it("rejects an unknown status and an unknown order", async () => {
    const { token } = await loginAs("admin");
    const badStatus = await request(app)
      .post("/api/v1/order/status")
      .set(bearer(token))
      .send({ orderId: "0".repeat(24), status: "Stolen" });
    expect(badStatus.status).toBe(400);
    const missing = await request(app)
      .post("/api/v1/order/status")
      .set(bearer(token))
      .send({ orderId: "0".repeat(24), status: "Delivered" });
    expect(missing.status).toBe(404);
  });

  it("lets an admin remove a plant", async () => {
    const { token } = await loginAs("admin");
    const plant = await createPlant({ image: "does-not-exist.png" });
    const res = await request(app)
      .post("/api/v1/plant/remove")
      .set(bearer(token))
      .send({ id: plant._id.toString() });
    expect(res.status).toBe(200);
    expect(await plantModel.findById(plant._id)).toBeNull();
  });

  it("keeps the plant list public", async () => {
    await createPlant();
    const res = await request(app).get("/api/v1/plant/list");
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });
});
