import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { DEMO_ITEMS } from "@/lib/demoInventory";
import type { InventoryItem } from "@/lib/inventory";
import { sortItems, valueBy } from "@/lib/insights";
import Index from "@/pages/Index";

const item = (name: string, fields: Partial<InventoryItem> = {}): InventoryItem => ({
  ...DEMO_ITEMS[0], id: name, name, articlePrice: 0, date: "", location: "", ...fields,
});
const names = (items: InventoryItem[]) => items.map((i) => i.name);

describe("sortItems", () => {
  it("sorts by price and name without changing the original list", () => {
    const items = [item("box 10", { articlePrice: 5 }), item("Box 2", { articlePrice: 50 }), item("apple", { articlePrice: 20 })];
    expect(names(sortItems(items, "priceHigh"))).toEqual(["Box 2", "apple", "box 10"]);
    expect(names(sortItems(items, "priceLow"))).toEqual(["box 10", "apple", "Box 2"]);
    expect(names(sortItems(items, "name"))).toEqual(["apple", "Box 2", "box 10"]);
    expect(names(items)).toEqual(["box 10", "Box 2", "apple"]);
  });

  it("puts items without a date last in both directions", () => {
    const items = [item("none"), item("old", { date: "2020-01-01" }), item("new", { date: "2025-01-01" })];
    expect(names(sortItems(items, "dateNew"))).toEqual(["new", "old", "none"]);
    expect(names(sortItems(items, "dateOld"))).toEqual(["old", "new", "none"]);
  });
});

describe("valueBy", () => {
  it("adds up each place, ignoring case and spaces, largest first", () => {
    const items = [
      item("a", { location: "Office", articlePrice: 10 }),
      item("b", { location: "office ", articlePrice: 15 }),
      item("c", { articlePrice: 40 }),
    ];
    expect(valueBy(items, "location")).toEqual([
      { label: "No location", value: 40, count: 1 },
      { label: "Office", value: 25, count: 2 },
    ]);
  });

  it("combines the smallest groups and still adds up to the total", () => {
    const items = [1, 2, 3, 4, 5, 6, 7].map((n) => item(`i${n}`, { location: `Room ${n}`, articlePrice: n }));
    const groups = valueBy(items, "location");
    expect(groups).toHaveLength(5);
    expect(groups.at(-1)).toEqual({ label: "3 more", value: 6, count: 3 });
    expect(groups.reduce((sum, group) => sum + group.value, 0)).toBe(28);
  });
});

describe("inventory page", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("inventoryDemoMode", "true");
  });

  const renderPage = () =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter><AuthProvider><Index /></AuthProvider></MemoryRouter>
      </QueryClientProvider>,
    );

  it("shows the total and the breakdown, and updates the running total when filtered", () => {
    renderPage();
    expect(screen.getByText("$1,609.00")).toBeInTheDocument();
    const byCategory = within(screen.getByRole("list", { name: "Value by category" }));
    expect(byCategory.getAllByRole("listitem")[0]).toHaveTextContent("Electronics$740.0046% of total, 1 item");

    fireEvent.click(screen.getByRole("button", { name: "Books" }));
    expect(screen.getByText("1 item, $95.00")).toBeInTheDocument();
    expect(screen.getByText("$1,609.00")).toBeInTheDocument();
  });

  it("remembers the sort order and a closed breakdown", () => {
    localStorage.setItem("inventorySort", '"priceHigh"');
    const { unmount } = renderPage();
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toContain("Ultrabook 14-inch");
    const cards = () => screen.getAllByRole("button", { name: /^Delete / }).map((b) => b.getAttribute("aria-label"));
    expect(cards()[0]).toBe("Delete Ultrabook 14-inch");
    expect(cards().at(-1)).toBe("Delete Design classics collection");

    fireEvent.click(screen.getByRole("button", { name: "Value breakdown" }));
    unmount();
    renderPage();
    expect(screen.queryByRole("list", { name: "Value by category" })).not.toBeInTheDocument();
  });

  it("ignores a saved sort order it does not know", () => {
    localStorage.setItem("inventorySort", '"toString"');
    renderPage();
    expect(screen.getByRole("combobox", { name: "Sort items" })).toHaveTextContent("Recently added");
  });
});
