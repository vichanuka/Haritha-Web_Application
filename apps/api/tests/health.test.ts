import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("app", () => {
  it("responds on the root route", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
    expect(res.text).toBe("API Working");
  });

  it("gives every response a request id", async () => {
    const res = await request(app).get("/");
    expect(res.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("keeps a safe incoming request id and replaces an unsafe one", async () => {
    const kept = await request(app).get("/").set("X-Request-Id", "abc-123");
    expect(kept.headers["x-request-id"]).toBe("abc-123");
    const replaced = await request(app).get("/").set("X-Request-Id", "bad id <script>");
    expect(replaced.headers["x-request-id"]).not.toContain("bad");
  });
});

describe("health checks", () => {
  it("/healthz reports the process is up", async () => {
    const res = await request(app).get("/healthz");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("/readyz reports ready while the database is connected", async () => {
    const res = await request(app).get("/readyz");
    expect(res.status).toBe(200);
    expect(res.body.checks.database).toBe("ok");
  });
});
