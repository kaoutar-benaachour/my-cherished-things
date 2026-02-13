import { InventoryItem, CATEGORY_ICONS } from "@/lib/inventory";
import { Trash2, MapPin } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

interface ItemCardProps {
  item: InventoryItem;
  onDelete: (id: string) => void;
  index: number;
}

export function ItemCard({ item, onDelete, index }: ItemCardProps) {
  const emoji = CATEGORY_ICONS[item.category] || "📦";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.03, duration: 0.2 }}
      className="group relative flex flex-col rounded-lg border bg-card p-4 shadow-card transition-shadow hover:shadow-card-hover"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2.5">
          <span className="text-2xl" role="img" aria-label={item.category}>
            {emoji}
          </span>
          <div>
            <h3 className="font-body text-sm font-semibold leading-tight text-foreground">
              {item.name}
            </h3>
            <span className="mt-0.5 inline-block rounded-sm bg-accent px-1.5 py-0.5 text-[10px] font-medium text-accent-foreground">
              {item.category}
            </span>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 opacity-0 transition-opacity group-hover:opacity-100 text-muted-foreground hover:text-destructive"
          onClick={() => onDelete(item.id)}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="font-medium">
          Qty: <span className="text-foreground">{item.quantity}</span>
        </span>
        {item.location && (
          <span className="flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            {item.location}
          </span>
        )}
      </div>

      {item.notes && (
        <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{item.notes}</p>
      )}
    </motion.div>
  );
}
