import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("app", () => {
  it("responds on the root route", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
    expect(res.text).toBe("API Working");
  });
});
