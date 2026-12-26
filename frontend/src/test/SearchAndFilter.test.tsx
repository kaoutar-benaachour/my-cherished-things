import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SearchAndFilter } from "@/components/inventory/SearchAndFilter";

function renderSearch(overrides: Partial<Parameters<typeof SearchAndFilter>[0]> = {}) {
  const props = {
    search: "",
    onSearchChange: vi.fn(),
    categories: ["All", "Books"],
    categoryFilter: "All",
    onCategoryChange: vi.fn(),
    aiSearch: null,
    aiPending: false,
    aiError: "",
    onAiSearch: vi.fn(),
    onClearAiSearch: vi.fn(),
    ...overrides,
  };
  render(<SearchAndFilter {...props} />);
  return props;
}

describe("AI search in the search bar", () => {
  it("sends the sentence when the button is clicked or Enter is pressed", () => {
    const props = renderSearch({ search: "books in the garage" });

    fireEvent.click(screen.getByRole("button", { name: /ai search/i }));
    fireEvent.keyDown(screen.getByLabelText("Search items"), { key: "Enter" });

    expect(props.onAiSearch).toHaveBeenCalledTimes(2);
    expect(props.onAiSearch).toHaveBeenCalledWith("books in the garage");
  });

  it("disables the button while the search box is empty", () => {
    renderSearch();
    expect(screen.getByRole("button", { name: /ai search/i })).toBeDisabled();
  });

  it("shows how the AI read the sentence and lets the user clear it", () => {
    const props = renderSearch({
      aiSearch: { query: "books over 50", filters: { category: "Books", minPrice: 50 } },
    });

    expect(screen.getByText("Books", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("From $50.00")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /clear/i }));
    expect(props.onClearAiSearch).toHaveBeenCalled();
  });

  it("shows the error message", () => {
    renderSearch({ aiError: "The AI is busy right now. Try again in a minute." });
    expect(screen.getByText(/busy right now/)).toBeInTheDocument();
  });
});
