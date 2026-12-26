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

  it("creates an account and opens the inventory", async () => {
    const registerSpy = vi
      .spyOn(api, "register")
      .mockResolvedValue({ accessToken: "a", refreshToken: "r", user: { id: "u", email: "new@example.com" } });
    renderLogin();

    fireEvent.click(screen.getByRole("button", { name: "Create an account" }));
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "new@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "long-enough" } });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText("Inventory page")).toBeInTheDocument();
    expect(registerSpy).toHaveBeenCalledWith("new@example.com", "long-enough");
  });

  it("asks for a longer password before creating an account", async () => {
    const registerSpy = vi.spyOn(api, "register");
    renderLogin();

    fireEvent.click(screen.getByRole("button", { name: "Create an account" }));
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "new@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "short" } });
    fireEvent.submit(screen.getByRole("button", { name: "Create account" }).closest("form")!);

    expect(await screen.findByText("Password must be at least 8 characters")).toBeInTheDocument();
    expect(registerSpy).not.toHaveBeenCalled();
  });

  it("shows the server's message when the email is already registered", async () => {
    vi.spyOn(api, "register").mockRejectedValue(new Error("Email already registered"));
    renderLogin();

    fireEvent.click(screen.getByRole("button", { name: "Create an account" }));
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "taken@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "long-enough" } });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText("Email already registered")).toBeInTheDocument();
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
