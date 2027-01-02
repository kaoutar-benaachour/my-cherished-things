import { beforeEach, describe, expect, it } from "vitest";
import { DEMO_ITEMS, formDataToDemoItem, getDemoItems, resetDemoItems, saveDemoItems } from "@/lib/demoInventory";

beforeEach(() => localStorage.clear());

describe("demo inventory", () => {
  it("starts with the sample items", () => {
    expect(getDemoItems()).toEqual(DEMO_ITEMS);
  });

  it("keeps a visitor's changes in the browser until the demo is reset", () => {
    saveDemoItems(DEMO_ITEMS.slice(0, 2));
    expect(getDemoItems()).toHaveLength(2);

    resetDemoItems();
    expect(getDemoItems()).toEqual(DEMO_ITEMS);
  });

  it("falls back to the sample items if saved data is corrupted", () => {
    localStorage.setItem("inventoryDemoItems", "{not json");
    expect(getDemoItems()).toEqual(DEMO_ITEMS);
  });

  it("builds an item from the form, converting the price and keeping existing photos", async () => {
    const previous = DEMO_ITEMS[0];
    const form = new FormData();
    form.set("name", "Renamed camera");
    form.set("category", "Collectibles");
    form.set("articlePrice", "210.5");
    form.append("photos", new File(["image"], "new.png", { type: "image/png" }));

    const item = await formDataToDemoItem(form, previous);

    expect(item.id).toBe(previous.id);
    expect(item.name).toBe("Renamed camera");
    expect(item.articlePrice).toBe(210.5);
    expect(item.photos).toHaveLength(previous.photos.length + 1);
    expect(item.photos.at(-1)?.url).toMatch(/^data:image\/png;base64,/);
  });

  it("drops the photos marked for removal", async () => {
    const previous = DEMO_ITEMS[0];
    const form = new FormData();
    form.append("removePhotoIds", previous.photos[0].id);
    expect((await formDataToDemoItem(form, previous)).photos).toEqual([]);
  });
});
