import { describe, expect, it } from "vitest";
import { DEMO_ITEMS } from "@/lib/demoInventory";
import { describeFilters, matchesFilters, type SearchFilters } from "@/lib/searchFilters";

const namesMatching = (filters: SearchFilters) =>
  DEMO_ITEMS.filter((item) => matchesFilters(item, filters)).map((item) => item.name);

describe("matchesFilters", () => {
  it("matches everything when there are no filters", () => {
    expect(namesMatching({})).toHaveLength(DEMO_ITEMS.length);
  });

  it("combines category, location and price", () => {
    expect(namesMatching({ category: "Electronics", location: "office", minPrice: 200 })).toEqual(["Ultrabook 14-inch", "Wireless headphones"]);
    expect(namesMatching({ category: "Electronics", maxPrice: 100 })).toEqual([]);
  });

  it("searches text in the name and notes, ignoring case", () => {
    expect(namesMatching({ text: "CAMERA" })).toEqual(["Polaroid instant camera"]);
    expect(namesMatching({ text: "toolbox" })).toEqual(["Cordless drill"]);
  });

  it("filters by company and purchase date", () => {
    expect(namesMatching({ company: "northstar" })).toEqual(["Polaroid instant camera"]);
    expect(namesMatching({ company: "Marlow and Co" })).toEqual(["Green velvet sofa", "Black wooden chair"]);
    expect(namesMatching({ dateFrom: "2026-05-01", dateTo: "2026-05-31" })).toEqual(["Ultrabook 14-inch"]);
  });

  it("never matches an item without a date when a date filter is set", () => {
    const undated = { ...DEMO_ITEMS[0], date: "" };
    expect(matchesFilters(undated, { dateFrom: "2000-01-01" })).toBe(false);
  });
});

describe("describeFilters", () => {
  it("turns filters into readable labels", () => {
    expect(describeFilters({ category: "Books", location: "garage", minPrice: 50 })).toEqual([
      "Books",
      "Location: garage",
      "From $50.00",
    ]);
  });
});
