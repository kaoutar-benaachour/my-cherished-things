import type { InventoryItem } from "@/lib/inventory";

export const SORT_OPTIONS = {
  added: "Recently added",
  priceHigh: "Price: high to low",
  priceLow: "Price: low to high",
  name: "Name: A to Z",
  dateNew: "Date: newest first",
  dateOld: "Date: oldest first",
} as const;

export type SortKey = keyof typeof SORT_OPTIONS;

export const isSortKey = (value: unknown): value is SortKey =>
  typeof value === "string" && Object.keys(SORT_OPTIONS).includes(value);

// Dates are YYYY-MM-DD strings, so comparing them as text works.
const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

// Items without a date go last in both directions.
const byDate = (a: InventoryItem, b: InventoryItem, direction: 1 | -1) =>
  !a.date || !b.date ? Number(!a.date) - Number(!b.date) : direction * byText(a.date, b.date);

const COMPARE: Record<SortKey, (a: InventoryItem, b: InventoryItem) => number> = {
  added: (a, b) => byText(b.createdAt, a.createdAt),
  priceHigh: (a, b) => b.articlePrice - a.articlePrice,
  priceLow: (a, b) => a.articlePrice - b.articlePrice,
  name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }),
  dateNew: (a, b) => byDate(a, b, -1),
  dateOld: (a, b) => byDate(a, b, 1),
};

export const sortItems = (items: InventoryItem[], key: SortKey) => [...items].sort(COMPARE[key]);

export const totalValue = (items: InventoryItem[]) => items.reduce((sum, item) => sum + item.articlePrice, 0);

export interface ValueGroup {
  label: string;
  value: number;
  count: number;
}

/**
 * Adds up item values per group, largest first. Groups past the limit are
 * combined into one last row, so the rows always add up to the total.
 */
export function valueBy(items: InventoryItem[], field: "category" | "location", limit = 5): ValueGroup[] {
  const groups = new Map<string, ValueGroup>();
  for (const item of items) {
    const label = item[field].trim();
    const key = label.toLowerCase(); // "Office" and "office" are the same place
    const group = groups.get(key) ?? { label: label || `No ${field}`, value: 0, count: 0 };
    group.value += item.articlePrice;
    group.count += 1;
    groups.set(key, group);
  }

  const sorted = [...groups.values()].sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
  if (sorted.length <= limit) return sorted;

  const rest = sorted.slice(limit - 1);
  return [
    ...sorted.slice(0, limit - 1),
    {
      label: `${rest.length} more`,
      value: rest.reduce((sum, group) => sum + group.value, 0),
      count: rest.reduce((sum, group) => sum + group.count, 0),
    },
  ];
}
