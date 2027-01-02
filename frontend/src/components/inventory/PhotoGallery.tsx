import { useState } from "react";
import { Maximize2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CategoryIcon } from "@/components/inventory/CategoryIcon";
import type { InventoryItem } from "@/lib/inventory";

/** One large photo with thumbnails below. Clicking the photo shows all of it, uncropped. */
export function PhotoGallery({ item }: { item: InventoryItem }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Falls back to the first photo, also when the selected one has been removed.
  const photo = item.photos.find((p) => p.id === selectedId) ?? item.photos[0];

  if (!photo) {
    return (
      <div className="flex aspect-[4/3] flex-col items-center justify-center gap-3 rounded-xl bg-accent text-accent-foreground">
        <CategoryIcon category={item.category} className="h-16 w-16" />
        <p className="text-sm">No photos yet</p>
      </div>
    );
  }

  const number = item.photos.indexOf(photo) + 1;

  return (
    <div className="space-y-3">
      <Dialog>
        <DialogTrigger asChild>
          <button type="button" aria-label="View full photo" className="group relative block aspect-[4/3] w-full overflow-hidden rounded-xl border bg-muted shadow-card">
            <img src={photo.url} alt={`${item.name}, photo ${number}`} className="h-full w-full object-cover" />
            <span className="absolute bottom-3 right-3 rounded-md bg-black/60 p-2 text-white">
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </button>
        </DialogTrigger>
        <DialogContent className="max-w-4xl">
          <DialogTitle className="pr-8 font-display">{item.name}</DialogTitle>
          <DialogDescription className="sr-only">Photo {number} of {item.photos.length}</DialogDescription>
          <img src={photo.url} alt={`${item.name}, photo ${number}`} className="max-h-[75vh] w-full object-contain" />
        </DialogContent>
      </Dialog>
      {item.photos.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {item.photos.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              aria-label={`Show photo ${i + 1}`}
              aria-pressed={p.id === photo.id}
              className={`h-16 w-20 overflow-hidden rounded-md border-2 transition-opacity ${p.id === photo.id ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"}`}
            >
              <img src={p.url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
