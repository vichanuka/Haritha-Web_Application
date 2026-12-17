import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { SettingsModel } from "../src/modules/settings/settings.model.js";
import { bearer, loginAs } from "./helpers.js";

describe("settings", () => {
  it("creates the defaults on first read", async () => {
    const res = await request(app).get("/api/v1/settings");
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ deliveryFeeLkr: 150 });
    expect(await SettingsModel.countDocuments()).toBe(1);
  });

  it("returns stored values and keeps a single document", async () => {
    await SettingsModel.create({ deliveryFeeLkr: 200 });
    const res = await request(app).get("/api/v1/settings");
    expect(res.body.data).toEqual({ deliveryFeeLkr: 200 });
    expect(await SettingsModel.countDocuments()).toBe(1);
  });
});

describe("admin settings", () => {
  it("needs an admin", async () => {
    const put = () => request(app).put("/api/v1/settings").send({ deliveryFeeLkr: 200 });
    expect((await put()).status).toBe(401);
    const { token } = await loginAs("customer");
    expect((await put().set(bearer(token))).status).toBe(403);
  });

  it("changes the delivery fee shown to shoppers", async () => {
    const { token } = await loginAs("admin");
    const res = await request(app)
      .put("/api/v1/settings")
      .set(bearer(token))
      .send({ deliveryFeeLkr: 250 });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ deliveryFeeLkr: 250 });
    expect((await request(app).get("/api/v1/settings")).body.data).toEqual({ deliveryFeeLkr: 250 });
    expect(await SettingsModel.countDocuments()).toBe(1);
  });

  it("rejects bad values", async () => {
    const { token } = await loginAs("admin");
    for (const deliveryFeeLkr of [-1, 1.5, "abc", 1_000_000]) {
      const res = await request(app)
        .put("/api/v1/settings")
        .set(bearer(token))
        .send({ deliveryFeeLkr });
      expect(res.status).toBe(400);
    }
  });
});
