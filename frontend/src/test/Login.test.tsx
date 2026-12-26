import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { api } from "@/lib/api";
import Login from "@/pages/Login";

function renderLogin() {
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<p>Inventory page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

function signIn(email: string, password: string) {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("login page", () => {
  it("opens the inventory after a successful sign-in", async () => {
    vi.spyOn(api, "login").mockResolvedValue({ accessToken: "a", refreshToken: "r", user: { id: "u", email: "me@example.com" } });
    renderLogin();

    signIn("me@example.com", "secret-pass");

    expect(await screen.findByText("Inventory page")).toBeInTheDocument();
  });

  it("shows the server's message when sign-in fails", async () => {
    vi.spyOn(api, "login").mockRejectedValue(new Error("Internal server error"));
    renderLogin();

    signIn("me@example.com", "secret-pass");

    expect(await screen.findByText("Internal server error")).toBeInTheDocument();
  });

  it("opens the browser-only demo without signing in", async () => {
    const loginSpy = vi.spyOn(api, "login");
    renderLogin();

    fireEvent.click(screen.getByRole("button", { name: "Try the demo" }));

    expect(await screen.findByText("Inventory page")).toBeInTheDocument();
    expect(localStorage.getItem("inventoryDemoMode")).toBe("true");
    expect(loginSpy).not.toHaveBeenCalled();
  });
});
