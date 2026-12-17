import { describe, it, expect } from "vitest";
import request from "supertest";
import type { Types } from "mongoose";
import app from "../src/app.js";
import { UserModel as userModel } from "../src/modules/users/user.model.js";
import { loginAs, bearer, createPlant } from "./helpers.js";

const cartOf = async (userId: Types.ObjectId) =>
  (await userModel.findById(userId).lean())!.cartData;

describe("cart", () => {
  it("counts every click when many adds arrive at once", async () => {
    const { token, user } = await loginAs();
    const plant = await createPlant();
    const itemId = plant._id.toString();
    await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app).post("/api/v1/cart/add").set(bearer(token)).send({ itemId }),
      ),
    );
    expect((await cartOf(user._id))[itemId]).toBe(5);
  });

  it("decrements and removes the entry at zero", async () => {
    const { token, user } = await loginAs();
    const plant = await createPlant();
    const itemId = plant._id.toString();
    await request(app).post("/api/v1/cart/add").set(bearer(token)).send({ itemId });
    await request(app).post("/api/v1/cart/remove").set(bearer(token)).send({ itemId });
    expect(await cartOf(user._id)).toEqual({});
    // removing again does not go negative
    await request(app).post("/api/v1/cart/remove").set(bearer(token)).send({ itemId });
    expect(await cartOf(user._id)).toEqual({});
  });

  it("rejects unknown plants and invalid ids", async () => {
    const { token } = await loginAs();
    const unknown = await request(app)
      .post("/api/v1/cart/add")
      .set(bearer(token))
      .send({ itemId: "0".repeat(24) });
    expect(unknown.status).toBe(404);
    const invalid = await request(app)
      .post("/api/v1/cart/add")
      .set(bearer(token))
      .send({ itemId: "__proto__" });
    expect(invalid.status).toBe(400);
  });

  it("returns the cart", async () => {
    const { token } = await loginAs();
    const plant = await createPlant();
    await request(app)
      .post("/api/v1/cart/add")
      .set(bearer(token))
      .send({ itemId: plant._id.toString() });
    const res = await request(app).post("/api/v1/cart/get").set(bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.cartData).toEqual({ [plant._id.toString()]: 1 });
  });
});

describe("set quantity", () => {
  it("sets a quantity directly and removes the item at 0", async () => {
    const { token, user } = await loginAs();
    const plant = await createPlant();
    const itemId = plant._id.toString();
    const set = (quantity: number) =>
      request(app).post("/api/v1/cart/set").set(bearer(token)).send({ itemId, quantity });
    expect((await set(4)).status).toBe(200);
    expect((await cartOf(user._id))[itemId]).toBe(4);
    await set(0);
    expect(await cartOf(user._id)).toEqual({});
    expect((await set(101)).status).toBe(400);
    expect((await set(-1)).status).toBe(400);
  });
});
