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

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  try {
    const res = await fetch(`${BASE_URL}/auth/refresh`, {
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

  let res = await fetch(`${BASE_URL}${url}`, { ...options, headers });

  // If 401, try to refresh token and retry once
  if (res.status === 401) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      headers.set("Authorization", `Bearer ${newToken}`);
      res = await fetch(`${BASE_URL}${url}`, { ...options, headers });
    }
  }

  return res;
}

export const api = {
  async get<T = any>(url: string): Promise<T> {
    const res = await request(url);
    if (!res.ok) throw new Error((await res.json()).error || res.statusText);
    return res.json();
  },

  async post<T = any>(url: string, body: Record<string, any>): Promise<T> {
    const res = await request(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error((await res.json()).error || res.statusText);
    return res.json();
  },

  async put<T = any>(url: string, body: Record<string, any>): Promise<T> {
    const res = await request(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error((await res.json()).error || res.statusText);
    return res.json();
  },

  async del<T = any>(url: string): Promise<T> {
    const res = await request(url, { method: "DELETE" });
    if (!res.ok) throw new Error((await res.json()).error || res.statusText);
    return res.json();
  },

  async upload<T = any>(url: string, formData: FormData, method: "POST" | "PUT" = "POST"): Promise<T> {
    // Don't set Content-Type — browser sets it with boundary for multipart
    const res = await request(url, { method, body: formData });
    if (!res.ok) throw new Error((await res.json()).error || res.statusText);
    return res.json();
  },

  // Auth-specific (no auto-retry)
  async login(email: string, password: string): Promise<{ accessToken: string; refreshToken: string; user: { id: string; email: string } }> {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw new Error((await res.json()).error || res.statusText);
    const data = await res.json();
    setTokens(data.accessToken, data.refreshToken);
    return data;
  },

  async register(email: string, password: string): Promise<{ accessToken: string; refreshToken: string; user: { id: string; email: string } }> {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw new Error((await res.json()).error || res.statusText);
    const data = await res.json();
    setTokens(data.accessToken, data.refreshToken);
    return data;
  },
};
