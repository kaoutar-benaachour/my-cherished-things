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

export const CATEGORY_ICONS: Record<string, string> = {
  Electronics: "\uD83D\uDCBB",
  Furniture: "\uD83E\uDE91",
  Clothing: "\uD83D\uDC55",
  Books: "\uD83D\uDCDA",
  Kitchen: "\uD83C\uDF73",
  Tools: "\uD83D\uDD27",
  Sports: "\u26BD",
  Collectibles: "\uD83C\uDFAD",
  Documents: "\uD83D\uDCC4",
  Other: "\uD83D\uDCE6",
};

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}
