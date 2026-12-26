import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { resetPrismaMock } from "./helpers.js";

vi.mock("../src/lib/prisma.js", async () => ({ default: (await import("./helpers.js")).prismaMock }));

const { default: app } = await import("../src/app.js");
const { env } = await import("../src/config/env.js");
const { signAccessToken } = await import("../src/services/auth.service.js");
const { parseSuggestion } = await import("../src/services/ai.service.js");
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

  it("limits each user to 10 suggestions per 10 minutes", async () => {
    fetchMock.mockImplementation(async () =>
      geminiReply({ name: "Mug", category: "Kitchen", description: "", estimatedValue: 5 }),
    );
    for (let i = 0; i < 10; i++) {
      expect((await suggestRequest()).status).toBe(200);
    }
    const res = await suggestRequest();
    expect(res.status).toBe(429);
    expect(fetchMock).toHaveBeenCalledTimes(10);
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
