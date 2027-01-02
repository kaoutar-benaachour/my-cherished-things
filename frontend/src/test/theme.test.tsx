import { beforeEach, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "next-themes";
import { ThemeToggle } from "@/components/ThemeToggle";

beforeEach(() => localStorage.clear());

it("switches between light and dark mode and remembers the choice", () => {
  const page = <ThemeProvider attribute="class" defaultTheme="system" enableSystem><ThemeToggle /></ThemeProvider>;
  const { unmount } = render(page);
  fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
  expect(document.documentElement).toHaveClass("dark");

  unmount();
  render(page);
  fireEvent.click(screen.getByRole("button", { name: "Switch to light mode" }));
  expect(document.documentElement).not.toHaveClass("dark");
});
