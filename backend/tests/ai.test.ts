import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { resetPrismaMock } from "./helpers.js";

vi.mock("../src/lib/prisma.js", async () => ({ default: (await import("./helpers.js")).prismaMock }));

const { default: app } = await import("../src/app.js");
const { env } = await import("../src/config/env.js");
const { signAccessToken } = await import("../src/services/auth.service.js");
const { parseSuggestion, parseSearchFilters } = await import("../src/services/ai.service.js");
const { resetAiRateLimit } = await import("../src/middleware/aiRateLimit.js");

const auth = { Authorization: `Bearer ${signAccessToken({ userId: "user-1", email: "owner@example.com" })}` };
const photo = Buffer.from("fake image bytes");

// What a successful Gemini response looks like.
function geminiReply(suggestion: unknown) {
  const body = { candidates: [{ content: { parts: [{ text: JSON.stringify(suggestion) }] } }] };
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

function suggestRequest() {
  return request(app)
    .post("/api/items/suggest")
    .set(auth)
    .attach("photo", photo, { filename: "camera.jpg", contentType: "image/jpeg" });
}

function searchRequest(query: unknown) {
  return request(app).post("/api/items/search").set(auth).send({ query });
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  resetPrismaMock();
  resetAiRateLimit();
  env.GEMINI_API_KEY = "test-key";
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => vi.unstubAllGlobals());

describe("POST /api/items/suggest", () => {
  it("requires sign-in", async () => {
    const res = await request(app).post("/api/items/suggest");
    expect(res.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("requires a photo", async () => {
    const res = await request(app).post("/api/items/suggest").set(auth);
    expect(res.status).toBe(400);
  });

  it("sends the photo to Gemini with the key in a header and returns the suggestion", async () => {
    fetchMock.mockResolvedValue(
      geminiReply({ name: "Vintage film camera", category: "Collectibles", description: "A 35mm camera.", estimatedValue: 120 }),
    );

    const res = await suggestRequest();

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      name: "Vintage film camera",
      category: "Collectibles",
      description: "A 35mm camera.",
      estimatedValue: 120,
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain(":generateContent");
    expect(url).not.toContain("test-key");
    expect(init.headers["x-goog-api-key"]).toBe("test-key");
    const sent = JSON.parse(init.body);
    expect(sent.contents[0].parts[1].inlineData).toEqual({ mimeType: "image/jpeg", data: photo.toString("base64") });
  });

  it("answers 503 when no API key is configured", async () => {
    env.GEMINI_API_KEY = "";
    const res = await suggestRequest();
    expect(res.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("passes on the free tier's quota limit as a friendly 429", async () => {
    fetchMock.mockResolvedValue(new Response("quota exceeded", { status: 429 }));
    const res = await suggestRequest();
    expect(res.status).toBe(429);
    expect(res.body.error).toMatch(/busy/);
  });

  it("asks the user to retry when the model is overloaded", async () => {
    fetchMock.mockResolvedValue(new Response("high demand", { status: 503 }));
    const res = await suggestRequest();
    expect(res.status).toBe(503);
    expect(res.body.error).toMatch(/busy/);
  });

  it("answers 502 when the AI service fails or cannot be reached", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValueOnce(new Response("server error", { status: 500 }));
    expect((await suggestRequest()).status).toBe(502);

    fetchMock.mockRejectedValueOnce(new Error("network down"));
    expect((await suggestRequest()).status).toBe(502);
  });

  it("limits each user to 20 AI requests per 10 minutes, shared by all AI features", async () => {
    fetchMock.mockImplementation(async () =>
      geminiReply({ name: "Mug", category: "Kitchen", description: "", estimatedValue: 5 }),
    );
    for (let i = 0; i < 20; i++) {
      expect((await suggestRequest()).status).toBe(200);
    }
    expect((await suggestRequest()).status).toBe(429);
    expect((await searchRequest("mugs")).status).toBe(429);
    expect(fetchMock).toHaveBeenCalledTimes(20);
  });
});

describe("parseSuggestion", () => {
  it("falls back to Other for an unknown category and never returns a negative value", () => {
    const s = parseSuggestion(JSON.stringify({ name: "  Drone  ", category: "Gadgets", description: "x", estimatedValue: -40 }));
    expect(s).toEqual({ name: "Drone", category: "Other", description: "x", estimatedValue: 0 });
  });

  it("rejects a reply that is not usable JSON", () => {
    expect(() => parseSuggestion("not json")).toThrow();
    expect(() => parseSuggestion(JSON.stringify({ category: "Books" }))).toThrow();
  });
});

describe("POST /api/items/search", () => {
  it("requires sign-in", async () => {
    const res = await request(app).post("/api/items/search").send({ query: "cameras" });
    expect(res.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects an empty or very long search without calling Gemini", async () => {
    expect((await searchRequest("   ")).status).toBe(400);
    expect((await searchRequest(42)).status).toBe(400);
    expect((await searchRequest("a".repeat(201))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends only the sentence to Gemini and returns the checked filters", async () => {
    fetchMock.mockResolvedValue(geminiReply({ category: "Electronics", location: "office", minPrice: 200 }));

    const res = await searchRequest("electronics in the office over 200");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ filters: { category: "Electronics", location: "office", minPrice: 200 } });
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(sent.contents[0].parts).toHaveLength(1);
    expect(sent.contents[0].parts[0].text).toContain('"electronics in the office over 200"');
    expect(sent.generationConfig.responseSchema.properties.category.enum).toContain("Electronics");
  });

  it("asks the user to retry when the model is busy", async () => {
    fetchMock.mockResolvedValue(new Response("high demand", { status: 503 }));
    const res = await searchRequest("books");
    expect(res.status).toBe(503);
    expect(res.body.error).toMatch(/busy/);
  });
});

describe("parseSearchFilters", () => {
  it("keeps only valid values and drops empty ones", () => {
    const filters = parseSearchFilters(
      JSON.stringify({
        text: "  camera ",
        category: "Gadgets",
        location: "",
        minPrice: -5,
        maxPrice: 300,
        dateFrom: "last year",
        dateTo: "2026-06-30",
      }),
    );
    expect(filters).toEqual({ text: "camera", maxPrice: 300, dateTo: "2026-06-30" });
  });

  it("swaps a reversed price or date range", () => {
    expect(parseSearchFilters(JSON.stringify({ minPrice: 500, maxPrice: 100 }))).toEqual({ minPrice: 100, maxPrice: 500 });
    expect(parseSearchFilters(JSON.stringify({ dateFrom: "2026-12-31", dateTo: "2026-01-01" }))).toEqual({
      dateFrom: "2026-01-01",
      dateTo: "2026-12-31",
    });
  });

  it("drops a search text that is really the whole sentence", () => {
    expect(parseSearchFilters(JSON.stringify({ text: "stuff from Acme over 100", minPrice: 100 }))).toEqual({ minPrice: 100 });
  });

  it("rejects a reply that is not JSON", () => {
    expect(() => parseSearchFilters("not json")).toThrow();
  });
});
