import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { address, bearer, loginAs } from "./helpers.js";

type Saved = { _id: string; label: string; city: string; isDefault: boolean };
const base = "/api/v1/account/addresses";

describe("address book", () => {
  it("requires a login", async () => {
    expect((await request(app).get(base)).status).toBe(401);
  });

  it("makes the first address the default and keeps exactly one default", async () => {
    const { token } = await loginAs();
    const first = await request(app)
      .post(base)
      .set(bearer(token))
      .send({ ...address, label: "Home" });
    expect(first.status).toBe(201);
    expect(first.body.data).toHaveLength(1);
    expect(first.body.data[0]).toMatchObject({ label: "Home", isDefault: true });

    const second = await request(app)
      .post(base)
      .set(bearer(token))
      .send({ ...address, label: "Work", city: "Kandy", isDefault: true });
    const list: Saved[] = second.body.data;
    expect(list.map((a) => [a.label, a.isDefault])).toEqual([
      ["Work", true],
      ["Home", false],
    ]);

    // Deleting the default promotes the remaining one
    const work = list.find((a) => a.label === "Work")!;
    const after = await request(app).delete(`${base}/${work._id}`).set(bearer(token));
    expect(after.body.data).toEqual([expect.objectContaining({ label: "Home", isDefault: true })]);
  });

  it("updates an address and sets the default", async () => {
    const { token } = await loginAs();
    await request(app)
      .post(base)
      .set(bearer(token))
      .send({ ...address, label: "Home" });
    const added = await request(app)
      .post(base)
      .set(bearer(token))
      .send({ ...address, label: "Shop" });
    const shop = (added.body.data as Saved[]).find((a) => a.label === "Shop")!;

    const updated = await request(app)
      .put(`${base}/${shop._id}`)
      .set(bearer(token))
      .send({ ...address, label: "Shop", city: "Galle" });
    expect((updated.body.data as Saved[]).find((a) => a._id === shop._id)?.city).toBe("Galle");

    const made = await request(app).post(`${base}/${shop._id}/default`).set(bearer(token));
    expect(made.body.data[0]).toMatchObject({ _id: shop._id, isDefault: true });
  });

  it("only sees the caller's own addresses", async () => {
    const alice = await loginAs();
    const bob = await loginAs();
    const added = await request(app).post(base).set(bearer(alice.token)).send(address);
    const id = added.body.data[0]._id;
    expect((await request(app).get(base).set(bearer(bob.token))).body.data).toEqual([]);
    expect((await request(app).delete(`${base}/${id}`).set(bearer(bob.token))).status).toBe(404);
  });

  it("validates input and limits the number of addresses", async () => {
    const { token } = await loginAs();
    expect((await request(app).post(base).set(bearer(token)).send({ label: "x" })).status).toBe(
      400,
    );
    expect((await request(app).delete(`${base}/not-an-id`).set(bearer(token))).status).toBe(400);
    for (let i = 0; i < 10; i++) {
      await request(app)
        .post(base)
        .set(bearer(token))
        .send({ ...address, label: `A${i}` });
    }
    const eleventh = await request(app).post(base).set(bearer(token)).send(address);
    expect(eleventh.status).toBe(400);
    expect(eleventh.body.message).toMatch(/up to 10/);
  });
});
