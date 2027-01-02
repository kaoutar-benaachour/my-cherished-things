import { InventoryItem } from "@/lib/inventory";

const STORAGE_KEY = "inventoryDemoItems";
const unsplashPhoto = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=80`;
// The same photo, zoomed in on the middle.
const closeUp = (id: string) => `${unsplashPhoto(id)}&h=675&crop=focalpoint&fp-z=2.2`;

const demoItem = (
  key: string,
  fields: Pick<InventoryItem, "name" | "category" | "location" | "notes" | "date" | "reference" | "articlePrice"> & Partial<InventoryItem>,
  ...photoUrls: string[]
): InventoryItem => ({
  id: `demo-${key}`,
  clientCompany: "",
  clientCode: "",
  clientPhone: "",
  createdAt: `${fields.date}T10:00:00.000Z`,
  photos: photoUrls.map((url, i) => ({ id: `demo-${key}-photo-${i + 1}`, url })),
  ...fields,
});

export const DEMO_ITEMS: InventoryItem[] = [
  demoItem("sofa", {
    name: "Green velvet sofa", category: "Furniture", location: "Living room", date: "2026-11-14", reference: "FUR-021", articlePrice: 1290, clientCompany: "Marlow & Co.",
    notes: "Three-seater with wooden legs. Bought new, in excellent condition.",
  }, unsplashPhoto("1555041469-a586c61ea9bc")),
  demoItem("camera", {
    name: "Polaroid instant camera", category: "Collectibles", location: "Studio shelf", date: "2026-10-03", reference: "CAM-035", articlePrice: 139, clientCompany: "Northstar Studio",
    notes: "Works perfectly. Comes with two packs of film.",
  }, unsplashPhoto("1526170375885-4d8ecf77b99f")),
  demoItem("bike", {
    name: "Single-speed bicycle", category: "Sports", location: "Garage", date: "2026-08-22", reference: "BIK-007", articlePrice: 680,
    notes: "Leather saddle and bar tape. Serviced every spring.",
  }, unsplashPhoto("1485965120184-e220f721d03e"), closeUp("1485965120184-e220f721d03e")),
  demoItem("watch", {
    name: "Rose gold chronograph", category: "Collectibles", location: "Bedroom", date: "2026-07-09", reference: "ACC-009", articlePrice: 395,
    notes: "Leather strap. The box and papers are in the desk drawer.",
  }, unsplashPhoto("1522312346375-d1a52e2b99b3"), closeUp("1522312346375-d1a52e2b99b3")),
  demoItem("laptop", {
    name: "Ultrabook 14-inch", category: "Electronics", location: "Office", date: "2026-05-28", reference: "EL-204", articlePrice: 740,
    notes: "Lightweight work laptop with charger and sleeve.",
  }, unsplashPhoto("1496181133206-80ce9b88a853")),
  demoItem("headphones", {
    name: "Wireless headphones", category: "Electronics", location: "Office", date: "2026-04-16", reference: "EL-198", articlePrice: 249,
    notes: "Over-ear, with a travel case and USB-C cable.",
  }, unsplashPhoto("1505740420928-5e560c06d30e")),
  demoItem("jacket", {
    name: "Black leather jacket", category: "Clothing", location: "Bedroom", date: "2026-02-11", reference: "CLO-012", articlePrice: 260,
    notes: "Size M. Professionally cleaned last winter.",
  }, unsplashPhoto("1551028719-00167b16eac5")),
  demoItem("tent", {
    name: "Two-person tent", category: "Sports", location: "Garage", date: "2025-09-06", reference: "OUT-003", articlePrice: 310,
    notes: "Three-season tent with a groundsheet and spare pegs.",
  }, unsplashPhoto("1504280390367-361c6d9f38f4")),
  demoItem("drill", {
    name: "Cordless drill", category: "Tools", location: "Garage", date: "2025-06-19", reference: "TL-044", articlePrice: 159,
    notes: "Battery and charger included. Bits are in the red toolbox.",
  }, unsplashPhoto("1504148455328-c376907d081c")),
  demoItem("lamp", {
    name: "Grey floor lamp", category: "Furniture", location: "Office", date: "2025-04-30", reference: "FUR-019", articlePrice: 95,
    notes: "Adjustable head, standard E27 bulb.",
  }, unsplashPhoto("1507473885765-e6ed057f782c")),
  demoItem("chair", {
    name: "Black wooden chair", category: "Furniture", location: "Living room", date: "2025-01-19", reference: "FUR-018", articlePrice: 120, clientCompany: "Marlow & Co.",
    notes: "Spindle-back chair, one of a pair.",
  }, unsplashPhoto("1729525337632-b5cf67f7ea8f")),
  demoItem("books", {
    name: "Business book collection", category: "Books", location: "Living room", date: "2024-12-05", reference: "BK-052", articlePrice: 95,
    notes: "Nine books on startups and product design.",
  }, unsplashPhoto("1512820790803-83ca734da794")),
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
