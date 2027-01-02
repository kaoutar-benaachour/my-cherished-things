import { forwardRef } from "react";
import { Link } from "react-router-dom";
import { Calendar, Images, MapPin, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/inventory/CategoryIcon";
import { DeleteItemDialog } from "@/components/inventory/DeleteItemDialog";
import { formatCurrency, formatDate, type InventoryItem } from "@/lib/inventory";

interface ItemCardProps {
  item: InventoryItem;
  onDelete: (id: string) => Promise<unknown>;
  index: number;
  view?: "grid" | "list";
}

// Takes a ref because AnimatePresence measures cards as they leave.
export const ItemCard = forwardRef<HTMLDivElement, ItemCardProps>(({ item, onDelete, index, view = "grid" }, ref) => {
  const isList = view === "list";
  const photo = item.photos[0];

  return (
    <motion.div
      ref={ref}
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: Math.min(index, 10) * 0.03, duration: 0.2 }}
      className={`group relative flex overflow-hidden rounded-xl border bg-card shadow-card transition-shadow focus-within:ring-2 focus-within:ring-ring hover:shadow-card-hover ${isList ? "" : "flex-col"}`}
    >
      <div className={`relative shrink-0 overflow-hidden bg-muted ${isList ? "w-28" : "aspect-[4/3]"}`}>
        {photo ? (
          <img
            src={photo.url}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-accent text-accent-foreground">
            <CategoryIcon category={item.category} className={isList ? "h-7 w-7" : "h-12 w-12"} />
          </div>
        )}
        {!isList && item.photos.length > 1 && (
          <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-md bg-black/60 px-2 py-1 text-xs font-medium text-white">
            <Images className="h-3 w-3" aria-hidden="true" /> {item.photos.length}
            <span className="sr-only">photos</span>
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 break-words font-body text-base font-semibold leading-snug text-foreground">
            {/* The link covers the whole card, so a click anywhere opens the item. */}
            <Link to={`/item/${item.id}`} className="after:absolute after:inset-0 focus:outline-none">{item.name}</Link>
          </h3>
          {item.articlePrice > 0 && (
            <span className="shrink-0 font-semibold tabular-nums text-foreground">{formatCurrency(item.articlePrice)}</span>
          )}
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <CategoryIcon category={item.category} className="h-3.5 w-3.5" /> {item.category}
            </span>
            {item.location && (
              <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {item.location}</span>
            )}
            {isList && item.date && (
              <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" aria-hidden="true" /> {formatDate(item.date)}</span>
            )}
          </div>
          {/* Above the card's link. Hidden until hover only where hovering is possible. */}
          <div className="relative z-10 -mb-1.5 -mr-1.5 transition-opacity focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
            <DeleteItemDialog item={item} onDelete={onDelete}>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                aria-label={`Delete ${item.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </DeleteItemDialog>
          </div>
        </div>
      </div>
    </motion.div>
  );
});
ItemCard.displayName = "ItemCard";
