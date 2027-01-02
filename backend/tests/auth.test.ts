import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { prismaMock, resetPrismaMock } from "./helpers.js";

vi.mock("../src/lib/prisma.js", async () => ({ default: (await import("./helpers.js")).prismaMock }));

const { default: app } = await import("../src/app.js");
const { resetRateLimits } = await import("../src/middleware/rateLimit.js");
const { hashPassword, signRefreshToken } = await import("../src/services/auth.service.js");

const user = { id: "user-1", email: "owner@example.com" };

beforeEach(() => {
  resetPrismaMock();
  resetRateLimits();
});

describe("POST /api/auth/register", () => {
  it("requires an email and a password", async () => {
    const res = await request(app).post("/api/auth/register").send({ email: user.email });
    expect(res.status).toBe(400);
  });

  it("rejects a malformed email and a short password", async () => {
    const badEmail = await request(app).post("/api/auth/register").send({ email: "not-an-email", password: "secret-pass" });
    const shortPassword = await request(app).post("/api/auth/register").send({ email: user.email, password: "short" });

    expect(badEmail.status).toBe(400);
    expect(shortPassword.status).toBe(400);
    expect(shortPassword.body.error).toBe("Password must be at least 8 characters");
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it("rejects an email that is already registered", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ ...user, password: "hash" });
    const res = await request(app).post("/api/auth/register").send({ email: user.email, password: "secret-pass" });
    expect(res.status).toBe(409);
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it("stores a hashed password and returns tokens without it", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockImplementation(async ({ data }) => ({ ...user, password: data.password }));

    const res = await request(app).post("/api/auth/register").send({ email: user.email, password: "secret-pass" });

    expect(res.status).toBe(201);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.refreshToken).toEqual(expect.any(String));
    expect(res.body.user).toEqual(user);
    const saved = prismaMock.user.create.mock.calls[0][0].data.password;
    expect(saved).not.toBe("secret-pass");
    expect(JSON.stringify(res.body)).not.toContain(saved);
  });
});

describe("POST /api/auth/login", () => {
  it("gives the same answer for an unknown email and a wrong password", async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce(null);
    const unknown = await request(app).post("/api/auth/login").send({ email: "nobody@example.com", password: "whatever-1" });

    prismaMock.user.findUnique.mockResolvedValueOnce({ ...user, password: await hashPassword("right-pass") });
    const wrong = await request(app).post("/api/auth/login").send({ email: user.email, password: "wrong-pass" });

    expect(unknown.status).toBe(401);
    expect(wrong.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
  });

  it("returns tokens for valid credentials", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ ...user, password: await hashPassword("right-pass") });
    const res = await request(app).post("/api/auth/login").send({ email: user.email, password: "right-pass" });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.user).toEqual(user);
  });
});

describe("sign-in limits", () => {
  it("blocks sign-in after too many attempts", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    const attempt = () => request(app).post("/api/auth/login").send({ email: user.email, password: "guess" });
    for (let i = 0; i < 20; i++) expect((await attempt()).status).toBe(401);

    const blocked = await attempt();
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toMatch(/too many sign-in attempts/i);
  });

  it("blocks creating many accounts from one address", async () => {
    const attempt = () => request(app).post("/api/auth/register").send({});
    for (let i = 0; i < 10; i++) expect((await attempt()).status).toBe(400);
    expect((await attempt()).status).toBe(429);
  });
});

describe("POST /api/auth/refresh", () => {
  it("rejects an invalid refresh token", async () => {
    const res = await request(app).post("/api/auth/refresh").send({ refreshToken: "not-a-token" });
    expect(res.status).toBe(401);
  });

  it("issues new tokens for a valid refresh token", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ ...user, password: "hash" });
    const refreshToken = signRefreshToken({ userId: user.id, email: user.email });
    const res = await request(app).post("/api/auth/refresh").send({ refreshToken });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toEqual(expect.any(String));
  });
});

describe("GET /api/health", () => {
  it("reports ok when the database answers", async () => {
    prismaMock.$queryRaw.mockResolvedValue([{ "?column?": 1 }]);
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", database: "ok" });
  });

  it("reports 503 when the database is unreachable", async () => {
    prismaMock.$queryRaw.mockRejectedValue(new Error("connection refused"));
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(503);
    expect(res.body.database).toBe("unreachable");
  });
});
