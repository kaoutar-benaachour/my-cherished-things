import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  localStorage.clear();
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => vi.unstubAllGlobals());

describe("API client", () => {
  it("sends the saved access token", async () => {
    localStorage.setItem("accessToken", "access-1");
    fetchMock.mockResolvedValue(json([]));

    await api.get("/items");

    const headers = fetchMock.mock.calls[0][1].headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer access-1");
  });

  it("refreshes an expired token once and retries the request", async () => {
    localStorage.setItem("accessToken", "expired");
    localStorage.setItem("refreshToken", "refresh-1");
    fetchMock
      .mockResolvedValueOnce(json({ error: "Invalid or expired token" }, 401))
      .mockResolvedValueOnce(json({ accessToken: "access-2", refreshToken: "refresh-2" }))
      .mockResolvedValueOnce(json([{ id: "item-1" }]));

    const items = await api.get<{ id: string }[]>("/items");

    expect(items).toEqual([{ id: "item-1" }]);
    expect(localStorage.getItem("accessToken")).toBe("access-2");
    const retryHeaders = fetchMock.mock.calls[2][1].headers as Headers;
    expect(retryHeaders.get("Authorization")).toBe("Bearer access-2");
  });

  it("uses the API's error message", async () => {
    fetchMock.mockResolvedValue(json({ error: "Item not found" }, 404));
    await expect(api.get("/items/missing")).rejects.toThrow("Item not found");
  });

  it("still gives a readable error when the response is not JSON", async () => {
    fetchMock.mockResolvedValue(new Response("<html>Bad gateway</html>", { status: 502, statusText: "Bad Gateway" }));
    await expect(api.get("/items")).rejects.toThrow("Bad Gateway");
  });

  it("explains when the server cannot be reached", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(api.searchFilters("books", true)).rejects.toThrow("Could not reach the server");
    await expect(api.login("me@example.com", "secret-pass")).rejects.toThrow("Could not reach the server");
  });

  it("stores both tokens after signing in", async () => {
    fetchMock.mockResolvedValue(json({ accessToken: "a", refreshToken: "r", user: { id: "u", email: "me@example.com" } }));

    await api.login("me@example.com", "secret-pass");

    expect(localStorage.getItem("accessToken")).toBe("a");
    expect(localStorage.getItem("refreshToken")).toBe("r");
  });

  it("sends AI requests to the demo routes in demo mode", async () => {
    fetchMock.mockImplementation(async () => json({ filters: { category: "Books" } }));

    expect(await api.searchFilters("books")).toEqual({ category: "Books" });
    expect(await api.searchFilters("books", true)).toEqual({ category: "Books" });

    expect(fetchMock.mock.calls[0][0]).toMatch(/\/items\/search$/);
    expect(fetchMock.mock.calls[1][0]).toMatch(/\/demo\/search$/);
  });
});
