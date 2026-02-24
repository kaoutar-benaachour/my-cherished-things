export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  location: string;
  notes: string;
  photos: string[]; // base64 data URLs stored in localStorage
  date: string; // date of acquisition / entry
  clientCompany: string;
  reference: string;
  articlePrice: number;
  clientCode: string;
  clientPhone: string;
  createdAt: string;
}

const STORAGE_KEY = "inventory-items";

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
  Electronics: "💻",
  Furniture: "🪑",
  Clothing: "👕",
  Books: "📚",
  Kitchen: "🍳",
  Tools: "🔧",
  Sports: "⚽",
  Collectibles: "🎭",
  Documents: "📄",
  Other: "📦",
};

export function getItems(): InventoryItem[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveItems(items: InventoryItem[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function addItem(item: Omit<InventoryItem, "id" | "createdAt">): InventoryItem {
  const items = getItems();
  const newItem: InventoryItem = {
    ...item,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  items.push(newItem);
  saveItems(items);
  return newItem;
}

export function deleteItem(id: string) {
  const items = getItems().filter((i) => i.id !== id);
  saveItems(items);
}

export function updateItem(id: string, updates: Partial<Omit<InventoryItem, "id" | "createdAt">>) {
  const items = getItems().map((i) => (i.id === id ? { ...i, ...updates } : i));
  saveItems(items);
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}
