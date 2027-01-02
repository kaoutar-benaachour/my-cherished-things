import { DEMO_ITEMS } from "@/lib/demoInventory";

// Demo items by column. The number is the photo's share of the column's height.
const COLUMNS: [string, number][][] = [
  [["watch", 4], ["sofa", 3], ["headphones", 3]],
  [["camera", 3], ["bike", 4], ["jacket", 3]],
  [["lamp", 3], ["tent", 3], ["chair", 4]],
];

const photoUrl = (key: string) =>
  DEMO_ITEMS.find((item) => item.id === `demo-${key}`)?.photos[0].url.replace("w=900", "w=640");

/** Photos of the demo's items, filling the side of the sign-in page. Decorative, and hidden on small screens. */
export function PhotoCollage() {
  return (
    <div aria-hidden="true" className="sticky top-0 hidden h-screen grid-cols-3 gap-3 p-3 lg:grid">
      {COLUMNS.map((column, i) => (
        <div key={i} className="flex min-h-0 flex-col gap-3">
          {column.map(([key, share]) => (
            <div key={key} className="min-h-0 overflow-hidden rounded-xl bg-muted" style={{ flex: `${share} 1 0` }}>
              <img src={photoUrl(key)} alt="" loading="lazy" className="h-full w-full object-cover" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
