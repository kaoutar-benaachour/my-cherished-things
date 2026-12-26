import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { prismaMock, resetPrismaMock } from "./helpers.js";

vi.mock("../src/lib/prisma.js", async () => ({ default: (await import("./helpers.js")).prismaMock }));

const { default: app } = await import("../src/app.js");
const { env } = await import("../src/config/env.js");
const { resetAiRateLimit } = await import("../src/middleware/aiRateLimit.js");

function geminiReply(value: unknown) {
  const body = { candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }] };
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

// Vercel's proxy sends the visitor's address in X-Forwarded-For.
const demoSearch = (ip = "203.0.113.1") =>
  request(app).post("/api/demo/search").set("X-Forwarded-For", ip).send({ query: "books" });

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  resetPrismaMock();
  resetAiRateLimit();
  env.GEMINI_API_KEY = "test-key";
  fetchMock = vi.fn(async () => geminiReply({ category: "Books" }));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => vi.unstubAllGlobals());

describe("demo AI routes", () => {
  it("search works without signing in and never touches the database", async () => {
    const res = await demoSearch();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ filters: { category: "Books" } });
    expect(prismaMock.item.findMany).not.toHaveBeenCalled();
  });

  it("photo suggestions work without signing in", async () => {
    fetchMock.mockResolvedValue(geminiReply({ name: "Mug", category: "Kitchen", description: "", estimatedValue: 5 }));
    const res = await request(app)
      .post("/api/demo/suggest")
      .attach("photo", Buffer.from("img"), { filename: "mug.jpg", contentType: "image/jpeg" });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Mug");
  });

  it("validates input like the signed-in routes", async () => {
    expect((await request(app).post("/api/demo/search").send({ query: "" })).status).toBe(400);
    expect((await request(app).post("/api/demo/suggest")).status).toBe(400);
  });

  it("limits each visitor to 15 requests per 10 minutes", async () => {
    for (let i = 0; i < 15; i++) {
      expect((await demoSearch()).status).toBe(200);
    }
    expect((await demoSearch()).status).toBe(429);
    // Another visitor is not affected.
    expect((await demoSearch("203.0.113.2")).status).toBe(200);
  });

  it("caps all demo visitors together at 250 requests a day", async () => {
    for (let i = 0; i < 250; i++) {
      expect((await demoSearch(`198.51.100.${i % 50}`)).status).toBe(200);
    }
    const res = await demoSearch("192.0.2.99");
    expect(res.status).toBe(429);
    expect(res.body.error).toMatch(/demo has used its AI requests for today/);
  });
});
