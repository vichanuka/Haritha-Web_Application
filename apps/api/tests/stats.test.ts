import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { OrderModel } from "../src/modules/orders/order.model.js";
import { address, bearer, createPlant, loginAs } from "./helpers.js";

const order = (fields: object) =>
  OrderModel.create({ userId: "x", items: [{ name: "Mango", quantity: 1 }], address, ...fields });

describe("GET /admin/stats", () => {
  it("needs an admin", async () => {
    expect((await request(app).get("/api/v1/admin/stats")).status).toBe(401);
    const { token } = await loginAs("customer");
    expect((await request(app).get("/api/v1/admin/stats").set(bearer(token))).status).toBe(403);
  });

  it("counts paid revenue, order statuses, stock and customers", async () => {
    const { token } = await loginAs("admin");
    await loginAs("customer");
    const old = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
    await order({ amount: 1000, payment: true, status: "Delivered", date: old });
    await order({ amount: 500, payment: true });
    await order({ amount: 999, payment: false });
    await createPlant({ name: "Low", stock: 2 });
    await createPlant({ name: "Out", stock: 0 });
    await createPlant({ name: "Untracked" });
    await createPlant({ name: "Hidden", isActive: false, stock: 1 });

    const res = await request(app).get("/api/v1/admin/stats").set(bearer(token));
    expect(res.status).toBe(200);
    const s = res.body.data;
    expect(s.revenue).toEqual({ total: 1500, last30Days: 500 });
    expect(s.orders).toMatchObject({
      paid: 2,
      last30Days: 1,
      unpaid: 1,
      byStatus: { "Order Processing": 1, "Out for Delivery": 0, Delivered: 1 },
    });
    expect(s.plants).toMatchObject({ total: 4, hidden: 1, outOfStock: 1 });
    expect(s.plants.lowStock.map((p: { name: string }) => p.name)).toEqual(["Out", "Low"]);
    expect(s.customers).toBe(1);
    expect(s.recentOrders).toHaveLength(3);
  });
});
