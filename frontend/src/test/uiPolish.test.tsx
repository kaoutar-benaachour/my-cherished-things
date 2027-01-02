import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AddItemDialog } from "@/components/inventory/AddItemDialog";
import { PhotoGallery } from "@/components/inventory/PhotoGallery";
import { SearchAndFilter } from "@/components/inventory/SearchAndFilter";
import { DEMO_ITEMS } from "@/lib/demoInventory";
import { formatDate } from "@/lib/inventory";

URL.createObjectURL = vi.fn(() => "blob:test");

const photos = [{ id: "a", url: "https://x.test/a.jpg" }, { id: "b", url: "https://x.test/b.jpg" }];
const item = { ...DEMO_ITEMS[0], name: "Sofa", photos };

describe("photo gallery", () => {
  it("switches photo from the thumbnails, and recovers when that photo is removed", () => {
    const { rerender } = render(<PhotoGallery item={item} />);
    expect(screen.getByAltText("Sofa, photo 1")).toHaveAttribute("src", photos[0].url);
    fireEvent.click(screen.getByRole("button", { name: "Show photo 2" }));
    expect(screen.getByAltText("Sofa, photo 2")).toHaveAttribute("src", photos[1].url);

    rerender(<PhotoGallery item={{ ...item, photos: [photos[0]] }} />);
    expect(screen.getByAltText("Sofa, photo 1")).toBeInTheDocument();
    rerender(<PhotoGallery item={{ ...item, photos: [] }} />);
    expect(screen.getByText("No photos yet")).toBeInTheDocument();
  });
});

describe("add form", () => {
  it("accepts a dropped photo and offers AI for it", () => {
    render(<AddItemDialog onAdd={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Add Item" }));
    fireEvent.drop(screen.getByText(/let AI fill in the details/), {
      dataTransfer: { files: [new File(["x"], "sofa.png", { type: "image/png" })] },
    });
    expect(screen.getByRole("button", { name: "Suggest details with AI" })).toBeInTheDocument();
  });
});

describe("example searches", () => {
  const props = {
    search: "", onSearchChange: vi.fn(), categoryFilter: "All", onCategoryChange: vi.fn(),
    aiSearch: null, aiPending: false, aiError: "", onClearAiSearch: vi.fn(),
  };

  it("runs the example as an AI search, and hides them with nothing to search", () => {
    const onAiSearch = vi.fn();
    const { rerender } = render(<SearchAndFilter {...props} categories={["All", "Books"]} onAiSearch={onAiSearch} />);
    fireEvent.click(screen.getByRole("button", { name: "things in the garage" }));
    expect(onAiSearch).toHaveBeenCalledWith("things in the garage");

    rerender(<SearchAndFilter {...props} categories={["All"]} onAiSearch={onAiSearch} />);
    expect(screen.queryByRole("button", { name: "things in the garage" })).not.toBeInTheDocument();
  });
});

it("formats a date as the same calendar day in every time zone", () => {
  expect(formatDate("2025-03-01")).toBe("Mar 1, 2025");
  expect(formatDate("unknown")).toBe("unknown");
});
