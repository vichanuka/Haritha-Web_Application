import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("security basics", () => {
  it("sends security headers and hides the framework", async () => {
    const res = await request(app).get("/");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("allows only the configured browser origins", async () => {
    const allowed = await request(app)
      .get("/api/v1/plant/list")
      .set("Origin", "http://localhost:5173");
    expect(allowed.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(allowed.headers["access-control-allow-credentials"]).toBe("true");
    const evil = await request(app).get("/api/v1/plant/list").set("Origin", "https://evil.example");
    expect(evil.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("rejects bodies over 100 kB", async () => {
    const res = await request(app)
      .post("/api/v1/user/login")
      .set("Content-Type", "application/json")
      .send(JSON.stringify({ email: "a@b.co", password: "x".repeat(110 * 1024) }));
    expect(res.status).toBe(413);
  });

  it("answers invalid JSON with 400", async () => {
    const res = await request(app)
      .post("/api/v1/user/login")
      .set("Content-Type", "application/json")
      .send("{not json");
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("answers unknown routes with a JSON 404", async () => {
    const res = await request(app).get("/api/v1/nope");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ success: false, message: "Not found" });
  });

  it("answers missing images with 404", async () => {
    const res = await request(app).get("/images/does-not-exist.png");
    expect(res.status).toBe(404);
  });
});
