import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { itemsToCsv } from "@/lib/csv";
import { DEMO_ITEMS, saveDemoItems } from "@/lib/demoInventory";
import Report from "@/pages/Report";

const base = { ...DEMO_ITEMS[0], notes: "", photos: [] };

describe("itemsToCsv", () => {
  const row = (fields: object) => itemsToCsv([{ ...base, ...fields }]).split("\r\n").slice(1).join("\r\n");

  it("writes a header and one row per item", () => {
    const lines = itemsToCsv(DEMO_ITEMS).split("\r\n");
    expect(lines).toHaveLength(DEMO_ITEMS.length + 1);
    expect(lines[0]).toMatch(/^Name,Category,Price \(USD\),Date/);
    expect(lines[1]).toContain("Vintage film camera,Collectibles,189.00,2025-03-14");
  });

  it("quotes commas, quotes and line breaks", () => {
    expect(row({ name: 'TV, 42" wide' })).toContain('"TV, 42"" wide"');
    expect(row({ notes: "one\ntwo" })).toContain('"one\ntwo"');
  });

  it("stops text from running as a formula but leaves phone numbers alone", () => {
    expect(row({ name: "=SUM(A1)" })).toMatch(/^'=SUM\(A1\),/);
    expect(row({ clientPhone: "+1 234 567 890" })).toContain(",+1 234 567 890,");
  });

  it("links to hosted photos and leaves out embedded ones", () => {
    const photos = [{ id: "a", url: "https://x.test/a.jpg" }, { id: "b", url: "data:image/png;base64,AAAA" }];
    expect(row({ photos })).toMatch(/,https:\/\/x\.test\/a\.jpg$/);
  });
});

describe("report page", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("inventoryDemoMode", "true");
  });

  const renderReport = () =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter><AuthProvider><Report /></AuthProvider></MemoryRouter>
      </QueryClientProvider>,
    );

  it("lists every item with the total, and prints", async () => {
    window.print = vi.fn();
    renderReport();
    expect(screen.getAllByRole("article")).toHaveLength(DEMO_ITEMS.length);
    expect(within(screen.getByRole("table")).getByRole("row", { name: /^Total 5 \$1,609\.00$/ })).toBeInTheDocument();
    expect(screen.getByText("March 14, 2025")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /print or save as pdf/i }));
    await waitFor(() => expect(window.print).toHaveBeenCalledTimes(1));
  });

  it("says which items have no value", () => {
    saveDemoItems([DEMO_ITEMS[1], { ...DEMO_ITEMS[0], articlePrice: 0 }]);
    renderReport();
    expect(screen.getByText(/1 item has no value recorded/)).toBeInTheDocument();
    expect(screen.getByText("No value recorded")).toBeInTheDocument();
  });

  it("offers nothing to export when there are no items", () => {
    saveDemoItems([]);
    renderReport();
    expect(screen.getByText(/add some items first/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /csv/i })).not.toBeInTheDocument();
  });
});
