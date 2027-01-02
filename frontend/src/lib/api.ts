import type { SearchFilters } from "@/lib/searchFilters";

const BASE_URL = import.meta.env.VITE_API_URL || "/api";

function getAccessToken(): string | null {
  return localStorage.getItem("accessToken");
}

function getRefreshToken(): string | null {
  return localStorage.getItem("refreshToken");
}

function setTokens(accessToken: string, refreshToken: string) {
  localStorage.setItem("accessToken", accessToken);
  localStorage.setItem("refreshToken", refreshToken);
}

export function clearTokens() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
}

// The browser's own message for an unreachable server is just "Failed to fetch".
async function send(url: string, options: RequestInit): Promise<Response> {
  try {
    return await fetch(url, options);
  } catch {
    throw new Error("Could not reach the server. Check your connection and try again.");
  }
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  try {
    const res = await send(`${BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    setTokens(data.accessToken, data.refreshToken);
    return data.accessToken;
  } catch {
    return null;
  }
}

async function request(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getAccessToken();
  const headers = new Headers(options.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let res = await send(`${BASE_URL}${url}`, { ...options, headers });

  // If 401, try to refresh token and retry once
  if (res.status === 401) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      headers.set("Authorization", `Bearer ${newToken}`);
      res = await send(`${BASE_URL}${url}`, { ...options, headers });
    }
  }

  return res;
}

type AuthResponse = { accessToken: string; refreshToken: string; user: { id: string; email: string } };

// Use the API's error message when there is one. Some failures (for example a
// host error page) are not JSON, so fall back to the HTTP status text.
async function errorFrom(res: Response): Promise<Error> {
  try {
    const body = await res.json();
    if (typeof body?.error === "string") return new Error(body.error);
  } catch {
    // Not JSON.
  }
  return new Error(res.statusText || `Request failed (${res.status})`);
}

export type ItemSuggestion = { name: string; category: string; description: string; estimatedValue: number };

export const api = {
  async get<T = unknown>(url: string): Promise<T> {
    const res = await request(url);
    if (!res.ok) throw await errorFrom(res);
    return res.json();
  },

  async post<T = unknown>(url: string, body: Record<string, unknown>): Promise<T> {
    const res = await request(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw await errorFrom(res);
    return res.json();
  },

  async put<T = unknown>(url: string, body: Record<string, unknown>): Promise<T> {
    const res = await request(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw await errorFrom(res);
    return res.json();
  },

  async del<T = unknown>(url: string): Promise<T> {
    const res = await request(url, { method: "DELETE" });
    if (!res.ok) throw await errorFrom(res);
    return res.json();
  },

  async upload<T = unknown>(url: string, formData: FormData, method: "POST" | "PUT" = "POST"): Promise<T> {
    // Leave Content-Type unset: the browser adds it with the multipart boundary.
    const res = await request(url, { method, body: formData });
    if (!res.ok) throw await errorFrom(res);
    return res.json();
  },

  // Demo mode has no account, so it uses the /demo routes, which need no sign-in.
  async suggestFromPhoto(photo: File, demo = false): Promise<ItemSuggestion> {
    const formData = new FormData();
    formData.append("photo", photo); // must match upload.single("photo") on the backend
    return api.upload<ItemSuggestion>(demo ? "/demo/suggest" : "/items/suggest", formData);
  },

  async searchFilters(query: string, demo = false): Promise<SearchFilters> {
    const { filters } = await api.post<{ filters: SearchFilters }>(demo ? "/demo/search" : "/items/search", { query });
    return filters;
  },

  // Auth-specific (no auto-retry)
  async login(email: string, password: string): Promise<AuthResponse> {
    const res = await send(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw await errorFrom(res);
    const data = await res.json();
    setTokens(data.accessToken, data.refreshToken);
    return data;
  },

  async register(email: string, password: string): Promise<AuthResponse> {
    const res = await send(`${BASE_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw await errorFrom(res);
    const data = await res.json();
    setTokens(data.accessToken, data.refreshToken);
    return data;
  },
};
