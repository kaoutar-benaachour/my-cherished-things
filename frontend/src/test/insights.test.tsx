import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { DEMO_ITEMS, saveDemoItems } from "@/lib/demoInventory";
import type { InventoryItem } from "@/lib/inventory";
import { sortItems, valueBy } from "@/lib/insights";
import Dashboard from "@/pages/Dashboard";
import Index from "@/pages/Index";
import ItemDetail from "@/pages/ItemDetail";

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

describe("items page and dashboard", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("inventoryDemoMode", "true");
  });

  const renderPage = (page = <Index />) =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter><AuthProvider>{page}</AuthProvider></MemoryRouter>
      </QueryClientProvider>,
    );

  it("shows the total, the breakdown and the most valuable items on the dashboard", () => {
    renderPage(<Dashboard />);
    expect(screen.getByText("$4,532.00")).toBeInTheDocument();
    const byCategory = within(screen.getByRole("list", { name: "Value by category" }));
    expect(byCategory.getAllByRole("listitem")[0]).toHaveTextContent("Furniture 3 items33% $1,505.00");
    const top = within(screen.getByRole("list", { name: "Most valuable items" })).getAllByRole("link");
    expect(top).toHaveLength(5);
    expect(top[0]).toHaveTextContent("Green velvet sofa");
    expect(screen.getByRole("link", { name: "Insurance report" })).toHaveAttribute("href", "/report");
  });

  it("goes back to the dashboard from an item opened there", () => {
    renderPage(
      <Routes>
        <Route path="/" element={<Link to="/dashboard">Open dashboard</Link>} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/item/:id" element={<ItemDetail />} />
      </Routes>,
    );
    fireEvent.click(screen.getByText("Open dashboard"));
    fireEvent.click(screen.getByRole("link", { name: /Green velvet sofa/ }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
  });

  it("explains an empty dashboard", () => {
    saveDemoItems([]);
    renderPage(<Dashboard />);
    expect(screen.getByText("No items yet")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Insurance report" })).not.toBeInTheDocument();
  });

  it("keeps charts off the items page and updates the running total when filtered", () => {
    renderPage();
    expect(screen.queryByRole("list", { name: "Value by category" })).not.toBeInTheDocument();
    expect(screen.getByText("12 items, $4,532.00")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Books" }));
    expect(screen.getByText("1 item, $95.00")).toBeInTheDocument();
  });

  it("remembers the sort order", () => {
    localStorage.setItem("inventorySort", '"priceHigh"');
    renderPage();
    const cards = screen.getAllByRole("button", { name: /^Delete / }).map((b) => b.getAttribute("aria-label"));
    expect(cards[0]).toBe("Delete Green velvet sofa");
    expect(cards.at(-1)).toBe("Delete Business book collection");
  });

  it("ignores a saved sort order it does not know", () => {
    localStorage.setItem("inventorySort", '"toString"');
    renderPage();
    expect(screen.getByRole("combobox", { name: "Sort items" })).toHaveTextContent("Recently added");
  });
});
