import { InventoryItem } from "@/lib/inventory";

const STORAGE_KEY = "inventoryDemoItems";
const unsplashPhoto = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;

export const DEMO_ITEMS: InventoryItem[] = [
  { id: "demo-camera", name: "Vintage film camera", category: "Collectibles", location: "Studio shelf", notes: "A well-kept 35mm camera, ready for its next photo walk.", photos: [{ id: "demo-camera-photo", url: unsplashPhoto("photo-1516035069371-29a1b244cc32") }], date: "2025-03-14", clientCompany: "Northstar Studio", reference: "CAM-035", articlePrice: 189, clientCode: "NS-014", clientPhone: "", createdAt: "2025-03-14T10:00:00.000Z" },
  { id: "demo-laptop", name: "Ultrabook 14-inch", category: "Electronics", location: "Office cabinet", notes: "Lightweight work laptop with charger and sleeve.", photos: [{ id: "demo-laptop-photo", url: unsplashPhoto("photo-1496181133206-80ce9b88a853") }], date: "2025-02-28", clientCompany: "", reference: "EL-204", articlePrice: 740, clientCode: "", clientPhone: "", createdAt: "2025-02-28T10:00:00.000Z" },
  { id: "demo-chair", name: "Cozy reading chair", category: "Furniture", location: "Living room", notes: "A comfortable reading chair with a soft throw blanket.", photos: [{ id: "demo-chair-photo", url: unsplashPhoto("photo-1729525337632-b5cf67f7ea8f") }], date: "2025-01-19", clientCompany: "Marlow & Co.", reference: "FUR-018", articlePrice: 320, clientCode: "MC-88", clientPhone: "", createdAt: "2025-01-19T10:00:00.000Z" },
  { id: "demo-books", name: "Design classics collection", category: "Books", location: "Bookshelf A", notes: "A set of five illustrated books on modern design.", photos: [{ id: "demo-books-photo", url: unsplashPhoto("photo-1512820790803-83ca734da794") }], date: "2024-12-05", clientCompany: "", reference: "BK-052", articlePrice: 95, clientCode: "", clientPhone: "", createdAt: "2024-12-05T10:00:00.000Z" },
  { id: "demo-watch", name: "Automatic field watch", category: "Other", location: "Display case", notes: "Stainless steel case, original strap included.", photos: [{ id: "demo-watch-photo", url: unsplashPhoto("photo-1523275335684-37898b6baf30") }], date: "2025-04-02", clientCompany: "Northstar Studio", reference: "ACC-009", articlePrice: 265, clientCode: "NS-014", clientPhone: "", createdAt: "2025-04-02T10:00:00.000Z" },
];

export function getDemoItems(): InventoryItem[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) as InventoryItem[] : DEMO_ITEMS;
  } catch {
    return DEMO_ITEMS;
  }
}

export function saveDemoItems(items: InventoryItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Browsers allow about 5 MB, which photos can fill.
    throw new Error("The demo is out of space in this browser. Remove some photos or reset the demo.");
  }
}

export function resetDemoItems() {
  localStorage.removeItem(STORAGE_KEY);
}

export async function formDataToDemoItem(formData: FormData, previous?: InventoryItem): Promise<InventoryItem> {
  const value = (key: string) => String(formData.get(key) ?? "");
  const uploadedPhotos = await Promise.all(formData.getAll("photos").filter((entry): entry is File => entry instanceof File && entry.size > 0).map(async (file) => ({
    id: crypto.randomUUID(),
    url: await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    }),
  })));
  const removedPhotoIds = formData.getAll("removePhotoIds");
  const keptPhotos = (previous?.photos ?? []).filter((photo) => !removedPhotoIds.includes(photo.id));
  return {
    id: previous?.id ?? crypto.randomUUID(), name: value("name"), category: value("category"),
    location: value("location"), notes: value("notes"), photos: [...keptPhotos, ...uploadedPhotos],
    date: value("date"), clientCompany: value("clientCompany"), reference: value("reference"),
    articlePrice: Number(value("articlePrice")) || 0, clientCode: value("clientCode"), clientPhone: value("clientPhone"),
    createdAt: previous?.createdAt ?? new Date().toISOString(),
  };
}
