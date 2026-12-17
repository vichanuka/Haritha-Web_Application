import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

// Stripe is replaced by a fake: tests never call the real service.
type LineItem = { price_data: { currency: string; unit_amount: number }; quantity: number };
const createSession = vi.fn(async (_params: { line_items: LineItem[] }) => ({
  url: "https://checkout.stripe.test/session",
}));
vi.mock("stripe", () => ({
  default: class {
    checkout = { sessions: { create: createSession } };
  },
}));

const { default: app } = await import("../src/app.js");
const { OrderModel: orderModel } = await import("../src/modules/orders/order.model.js");
const { loginAs, bearer, createPlant, address } = await import("./helpers.js");
const { PlantModel } = await import("../src/modules/catalog/plant.model.js");

beforeEach(() => createSession.mockClear());

describe("place order", () => {
  it("uses database prices, not the prices sent by the browser", async () => {
    const { token, user } = await loginAs();
    const mango = await createPlant({ name: "Mango", price: 120 });
    const guava = await createPlant({ name: "Guava", price: 45 });

    const res = await request(app)
      .post("/api/v1/order/place")
      .set(bearer(token))
      .send({
        address,
        amount: 1,
        items: [
          { _id: mango._id.toString(), quantity: 2, price: 1 },
          { _id: guava._id.toString(), quantity: 1, price: 1 },
        ],
      });
    expect(res.status).toBe(200);
    expect(res.body.success_url).toBe("https://checkout.stripe.test/session");

    const order = (await orderModel.findOne({ userId: user._id.toString() }))!;
    expect(order.amount).toBe(2 * 120 + 45 + 150); // Rs 435
    expect(order.items.map((i) => i.price)).toEqual([120, 45]);
    expect(order.exchangeRate).toBe(300);
    expect(order.chargedUsd).toBe(1.45);

    const lines = createSession.mock.calls[0]![0].line_items;
    expect(lines.map((l) => [l.price_data.currency, l.price_data.unit_amount, l.quantity])).toEqual(
      [
        ["usd", 40, 2],
        ["usd", 15, 1],
        ["usd", 50, 1],
      ],
    );
  });

  it("gives each order its own date", async () => {
    const { token } = await loginAs();
    const plant = await createPlant();
    const body = { address, items: [{ _id: plant._id.toString(), quantity: 1 }] };
    await request(app).post("/api/v1/order/place").set(bearer(token)).send(body);
    await new Promise((r) => setTimeout(r, 20));
    await request(app).post("/api/v1/order/place").set(bearer(token)).send(body);
    const [a, b] = await orderModel.find().sort({ _id: 1 });
    expect(b.date.getTime()).toBeGreaterThan(a.date.getTime());
  });

  it("validates the request", async () => {
    const { token } = await loginAs();
    const plant = await createPlant();
    const empty = await request(app)
      .post("/api/v1/order/place")
      .set(bearer(token))
      .send({ address, items: [] });
    expect(empty.status).toBe(400);
    const noAddress = await request(app)
      .post("/api/v1/order/place")
      .set(bearer(token))
      .send({ items: [{ _id: plant._id.toString(), quantity: 1 }] });
    expect(noAddress.status).toBe(400);
    const badQty = await request(app)
      .post("/api/v1/order/place")
      .set(bearer(token))
      .send({ address, items: [{ _id: plant._id.toString(), quantity: 0 }] });
    expect(badQty.status).toBe(400);
    const gone = await request(app)
      .post("/api/v1/order/place")
      .set(bearer(token))
      .send({ address, items: [{ _id: "0".repeat(24), quantity: 1 }] });
    expect(gone.status).toBe(400);
    expect(createSession).not.toHaveBeenCalled();
  });
});

describe("my orders", () => {
  it("returns only the caller's own orders", async () => {
    const alice = await loginAs();
    const bob = await loginAs();
    await orderModel.create({ userId: alice.user._id.toString(), items: [], amount: 1, address });
    await orderModel.create({ userId: bob.user._id.toString(), items: [], amount: 2, address });
    const res = await request(app).post("/api/v1/order/userorders").set(bearer(alice.token));
    expect(res.status).toBe(200);
    expect(res.body.data.map((o: { amount: number }) => o.amount)).toEqual([1]);
  });
});

describe("order records", () => {
  it("numbers orders in sequence and stores the totals and first status", async () => {
    const { token } = await loginAs();
    const plant = await createPlant({ price: 120 });
    const body = { address, items: [{ _id: plant._id.toString(), quantity: 2 }] };
    await request(app).post("/api/v1/order/place").set(bearer(token)).send(body);
    await request(app).post("/api/v1/order/place").set(bearer(token)).send(body);
    const [first, second] = await orderModel.find().sort({ _id: 1 });
    expect(first!.orderNumber).toBe("HEP-000001");
    expect(second!.orderNumber).toBe("HEP-000002");
    expect(first!.subtotal).toBe(240);
    expect(first!.deliveryFee).toBe(150);
    expect(first!.amount).toBe(390);
    expect(first!.statusHistory.map((s) => s.status)).toEqual(["Order Processing"]);
    expect(first!.createdAt).toBeInstanceOf(Date);
  });

  it("gives concurrent orders different numbers", async () => {
    const { token } = await loginAs();
    const plant = await createPlant();
    const body = { address, items: [{ _id: plant._id.toString(), quantity: 1 }] };
    await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app).post("/api/v1/order/place").set(bearer(token)).send(body),
      ),
    );
    const numbers = (await orderModel.find()).map((o) => o.orderNumber);
    expect(new Set(numbers).size).toBe(5);
  });
});

describe("delivery fee from the settings", () => {
  it("charges the fee the admin set", async () => {
    const { SettingsModel } = await import("../src/modules/settings/settings.model.js");
    await SettingsModel.create({ deliveryFeeLkr: 300 });
    const { token } = await loginAs();
    const plant = await createPlant({ price: 120 });
    const body = { address, items: [{ _id: plant._id.toString(), quantity: 1 }] };
    await request(app).post("/api/v1/order/place").set(bearer(token)).send(body);
    const order = (await orderModel.findOne())!;
    expect(order.deliveryFee).toBe(300);
    expect(order.amount).toBe(420);
    const lines = createSession.mock.calls[0]![0].line_items;
    expect(lines.map((l) => l.price_data.unit_amount)).toEqual([40, 100]);
  });

  it("leaves out the delivery line when delivery is free", async () => {
    const { SettingsModel } = await import("../src/modules/settings/settings.model.js");
    await SettingsModel.create({ deliveryFeeLkr: 0 });
    const { token } = await loginAs();
    const plant = await createPlant({ price: 600 });
    const body = { address, items: [{ _id: plant._id.toString(), quantity: 1 }] };
    await request(app).post("/api/v1/order/place").set(bearer(token)).send(body);
    expect((await orderModel.findOne())!.amount).toBe(600);
    expect(createSession.mock.calls[0]![0].line_items).toHaveLength(1);
  });
});

describe("stock after payment", () => {
  const placeAndGetOrder = async (items: { _id: string; quantity: number }[]) => {
    const { token } = await loginAs();
    await request(app).post("/api/v1/order/place").set(bearer(token)).send({ address, items });
    return (await orderModel.findOne().sort({ _id: -1 }))!;
  };
  const verify = (orderId: string, success: string) =>
    request(app).post("/api/v1/order/verify").send({ orderId, success });

  it("takes paid units off tracked stock, once", async () => {
    const counted = await createPlant({ name: "Counted", stock: 5 });
    const untracked = await createPlant({ name: "Untracked" });
    const order = await placeAndGetOrder([
      { _id: counted._id.toString(), quantity: 2 },
      { _id: untracked._id.toString(), quantity: 3 },
    ]);
    // placing alone does not change the stock
    expect((await PlantModel.findById(counted._id).lean())!.stock).toBe(5);

    expect((await verify(order._id.toString(), "true")).body.success).toBe(true);
    expect((await PlantModel.findById(counted._id).lean())!.stock).toBe(3);
    expect((await PlantModel.findById(untracked._id).lean())!.stock).toBeNull();

    // a second verify (e.g. a reload of the success page) changes nothing
    expect((await verify(order._id.toString(), "true")).body.success).toBe(true);
    expect((await PlantModel.findById(counted._id).lean())!.stock).toBe(3);
  });

  it("never goes below zero", async () => {
    const plant = await createPlant({ stock: 2 });
    const first = await placeAndGetOrder([{ _id: plant._id.toString(), quantity: 2 }]);
    const second = await placeAndGetOrder([{ _id: plant._id.toString(), quantity: 2 }]);
    await verify(first._id.toString(), "true");
    await verify(second._id.toString(), "true");
    expect((await PlantModel.findById(plant._id).lean())!.stock).toBe(0);
  });

  it("leaves the stock alone when payment fails", async () => {
    const plant = await createPlant({ stock: 4 });
    const order = await placeAndGetOrder([{ _id: plant._id.toString(), quantity: 1 }]);
    await verify(order._id.toString(), "false");
    expect((await PlantModel.findById(plant._id).lean())!.stock).toBe(4);
    expect(await orderModel.countDocuments()).toBe(0);
  });
});
