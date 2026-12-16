import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { SettingsModel } from "../src/modules/settings/settings.model.js";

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
