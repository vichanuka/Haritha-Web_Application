import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { UserModel as userModel } from "../src/modules/users/user.model.js";
import { createUser, loginAs, bearer, PASSWORD } from "./helpers.js";

const setCookies = (res: { headers: Record<string, unknown> }) =>
  (res.headers["set-cookie"] as string[] | undefined) ?? [];
const cookieNames = (res: { headers: Record<string, unknown> }) =>
  setCookies(res).map((c) => c.split("=")[0]);

describe("register", () => {
  it("creates a customer, returns an access token and sets an httpOnly refresh cookie", async () => {
    const res = await request(app)
      .post("/api/v1/user/register")
      .send({ name: "Asha", email: "Asha@Example.com", password: "long-enough-pw" });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toEqual({ name: "Asha", email: "asha@example.com", role: "customer" });
    const cookie = setCookies(res).find((c) => c.startsWith("haritha_rt="));
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Path=\/api\/v1\/user/);
    const stored = await userModel.findOne({ email: "asha@example.com" });
    expect(stored!.password).not.toBe("long-enough-pw");
  });

  it("ignores a role sent by the client", async () => {
    const res = await request(app)
      .post("/api/v1/user/register")
      .send({ name: "Eve", email: "eve@example.com", password: "long-enough-pw", role: "admin" });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("customer");
  });

  it("rejects a duplicate email with 409", async () => {
    await createUser({ email: "dup@example.com" });
    const res = await request(app)
      .post("/api/v1/user/register")
      .send({ name: "Dup", email: "dup@example.com", password: "long-enough-pw" });
    expect(res.status).toBe(409);
  });

  it("rejects an invalid email and a short password with 400", async () => {
    const bad = await request(app)
      .post("/api/v1/user/register")
      .send({ name: "X", email: "not-an-email", password: "long-enough-pw" });
    expect(bad.status).toBe(400);
    const short = await request(app)
      .post("/api/v1/user/register")
      .send({ name: "X", email: "x@example.com", password: "short" });
    expect(short.status).toBe(400);
    expect(short.body.message).toMatch(/at least 8/);
  });
});

describe("login", () => {
  it("uses the same message for an unknown email and a wrong password", async () => {
    const user = await createUser();
    const wrongPw = await request(app)
      .post("/api/v1/user/login")
      .send({ email: user.email, password: "nope-nope" });
    const unknown = await request(app)
      .post("/api/v1/user/login")
      .send({ email: "nobody@example.com", password: "nope-nope" });
    expect(wrongPw.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrongPw.body.message).toBe(unknown.body.message);
  });

  it("rejects MongoDB operators instead of matching any user", async () => {
    await createUser();
    const res = await request(app)
      .post("/api/v1/user/login")
      .send({ email: { $ne: null }, password: PASSWORD });
    expect(res.status).toBe(400);
  });

  it("refuses customers on the admin client", async () => {
    const user = await createUser();
    const res = await request(app)
      .post("/api/v1/user/login")
      .set("X-Client", "admin")
      .send({ email: user.email, password: PASSWORD });
    expect(res.status).toBe(403);
  });

  it("lets admins log in to the admin client with a separate cookie", async () => {
    const admin = await createUser({ role: "admin" });
    const res = await request(app)
      .post("/api/v1/user/login")
      .set("X-Client", "admin")
      .send({ email: admin.email, password: PASSWORD });
    expect(res.status).toBe(200);
    expect(cookieNames(res)).toContain("haritha_admin_rt");
  });
});

describe("refresh and logout", () => {
  it("issues a new access token from the refresh cookie and rotates the cookie", async () => {
    const user = await createUser();
    const login = await request(app)
      .post("/api/v1/user/login")
      .send({ email: user.email, password: PASSWORD });
    const cookie = setCookies(login)
      .find((c) => c.startsWith("haritha_rt="))!
      .split(";")[0]!;

    const first = await request(app).post("/api/v1/user/refresh").set("Cookie", cookie);
    expect(first.status).toBe(200);
    expect(first.body.user.email).toBe(user.email);
    expect(first.body.token).toBeTruthy();

    // The used refresh token was replaced: replaying it fails
    const replay = await request(app).post("/api/v1/user/refresh").set("Cookie", cookie);
    expect(replay.status).toBe(401);
  });

  it("returns 401 without a cookie", async () => {
    const res = await request(app).post("/api/v1/user/refresh");
    expect(res.status).toBe(401);
  });

  it("logout ends the session", async () => {
    const { agent } = await loginAs();
    const out = await agent.post("/api/v1/user/logout");
    expect(out.status).toBe(200);
    const after = await agent.post("/api/v1/user/refresh");
    expect(after.status).toBe(401);
  });
});

describe("access token", () => {
  it("is required for protected routes", async () => {
    const none = await request(app).post("/api/v1/order/userorders");
    expect(none.status).toBe(401);
    const garbage = await request(app).post("/api/v1/order/userorders").set(bearer("garbage"));
    expect(garbage.status).toBe(401);
  });

  it("is no longer accepted in the old 'token' header", async () => {
    const { token } = await loginAs();
    const res = await request(app).post("/api/v1/order/userorders").set("token", token);
    expect(res.status).toBe(401);
  });
});
