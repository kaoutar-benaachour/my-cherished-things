import { formatCurrency, type InventoryItem } from "@/lib/inventory";

// The filters the AI search returns. Every field is optional.
export interface SearchFilters {
  text?: string;
  category?: string;
  location?: string;
  company?: string;
  minPrice?: number;
  maxPrice?: number;
  dateFrom?: string; // YYYY-MM-DD
  dateTo?: string;
}

// "Marlow and Co" should find "Marlow & Co.": ignore case and punctuation,
// and read "&" as "and".
const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const contains = (value: string, part: string) => normalize(value).includes(normalize(part));

export function matchesFilters(item: InventoryItem, filters: SearchFilters): boolean {
  const { text, category, location, company, minPrice, maxPrice, dateFrom, dateTo } = filters;
  if (text && ![item.name, item.notes, item.reference].some((field) => contains(field, text))) return false;
  if (category && item.category !== category) return false;
  if (location && !contains(item.location, location)) return false;
  if (company && !contains(item.clientCompany, company)) return false;
  if (minPrice !== undefined && item.articlePrice < minPrice) return false;
  if (maxPrice !== undefined && item.articlePrice > maxPrice) return false;
  // Dates are YYYY-MM-DD strings, so comparing them as text works. Items
  // without a date cannot match a date filter.
  if (dateFrom && (!item.date || item.date < dateFrom)) return false;
  if (dateTo && (!item.date || item.date > dateTo)) return false;
  return true;
}

// Short labels shown as chips, so the user sees how the AI read the sentence.
export function describeFilters(filters: SearchFilters): string[] {
  const labels: string[] = [];
  if (filters.text) labels.push(`"${filters.text}"`);
  if (filters.category) labels.push(filters.category);
  if (filters.location) labels.push(`Location: ${filters.location}`);
  if (filters.company) labels.push(`Company: ${filters.company}`);
  if (filters.minPrice !== undefined) labels.push(`From ${formatCurrency(filters.minPrice)}`);
  if (filters.maxPrice !== undefined) labels.push(`Up to ${formatCurrency(filters.maxPrice)}`);
  if (filters.dateFrom) labels.push(`Since ${filters.dateFrom}`);
  if (filters.dateTo) labels.push(`Until ${filters.dateTo}`);
  return labels;
}
