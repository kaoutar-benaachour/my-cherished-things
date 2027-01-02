import { format, isValid, parseISO } from "date-fns";

export interface Photo {
  id: string;
  url: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  location: string;
  notes: string;
  photos: Photo[];
  date: string;
  clientCompany: string;
  reference: string;
  articlePrice: number;
  clientCode: string;
  clientPhone: string;
  createdAt: string;
}

export const CATEGORIES = [
  "Electronics",
  "Furniture",
  "Clothing",
  "Books",
  "Kitchen",
  "Tools",
  "Sports",
  "Collectibles",
  "Documents",
  "Other",
] as const;

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

/** Formats a YYYY-MM-DD date as that calendar day, whatever the time zone. */
export function formatDate(date: string, pattern = "MMM d, yyyy"): string {
  const parsed = parseISO(date);
  return isValid(parsed) ? format(parsed, pattern) : date;
}
