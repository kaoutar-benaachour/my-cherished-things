import type { InventoryItem } from "@/lib/inventory";

const COLUMNS: [string, (item: InventoryItem) => string][] = [
  ["Name", (item) => item.name],
  ["Category", (item) => item.category],
  ["Price (USD)", (item) => item.articlePrice.toFixed(2)],
  ["Date", (item) => item.date],
  ["Location", (item) => item.location],
  ["Reference", (item) => item.reference],
  ["Notes", (item) => item.notes],
  ["Company", (item) => item.clientCompany],
  ["Client code", (item) => item.clientCode],
  ["Phone", (item) => item.clientPhone],
  // Demo photos are stored inside the item as data, which is no use in a spreadsheet.
  ["Photo links", (item) => item.photos.map((p) => p.url).filter((url) => /^https?:/.test(url)).join(" ")],
];

function cell(value: string): string {
  // Spreadsheets run text starting with these characters as a formula. A leading
  // apostrophe stops that. Plain numbers and phone numbers are left alone.
  const risky = /^[=+\-@\t\r]/.test(value) && !/^[+-]?[\d\s().-]+$/.test(value);
  const safe = risky ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function itemsToCsv(items: InventoryItem[]): string {
  const rows = [COLUMNS.map(([title]) => title), ...items.map((item) => COLUMNS.map(([, read]) => read(item)))];
  return rows.map((row) => row.map(cell).join(",")).join("\r\n");
}

export function downloadCsv(items: InventoryItem[], fileName: string) {
  // The byte order mark tells Excel the file is UTF-8, so accents survive.
  const url = URL.createObjectURL(new Blob(["\uFEFF", itemsToCsv(items)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
