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
    expect(namesMatching({ category: "Electronics", location: "office", minPrice: 200 })).toEqual(["Ultrabook 14-inch"]);
    expect(namesMatching({ category: "Electronics", maxPrice: 100 })).toEqual([]);
  });

  it("searches text in the name and notes, ignoring case", () => {
    expect(namesMatching({ text: "CAMERA" })).toEqual(["Vintage film camera"]);
    expect(namesMatching({ text: "blanket" })).toEqual(["Cozy reading chair"]);
  });

  it("filters by company and purchase date", () => {
    expect(namesMatching({ company: "northstar" })).toEqual(["Vintage film camera", "Automatic field watch"]);
    expect(namesMatching({ company: "Marlow and Co" })).toEqual(["Cozy reading chair"]);
    expect(namesMatching({ dateFrom: "2025-03-01", dateTo: "2025-03-31" })).toEqual(["Vintage film camera"]);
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
