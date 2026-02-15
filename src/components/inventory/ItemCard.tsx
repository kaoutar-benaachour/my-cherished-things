import { InventoryItem, CATEGORY_ICONS, formatCurrency } from "@/lib/inventory";
import { Trash2, MapPin, Calendar, Building2, Phone, Hash, Tag, Eye } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface ItemCardProps {
  item: InventoryItem;
  onDelete: (id: string) => void;
  index: number;
}

export function ItemCard({ item, onDelete, index }: ItemCardProps) {
  const emoji = CATEGORY_ICONS[item.category] || "📦";
  const totalPrice = item.articlePrice * item.quantity;
  const navigate = useNavigate();

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.03, duration: 0.2 }}
      className="group relative flex flex-col rounded-xl border bg-card shadow-card transition-all hover:shadow-card-hover cursor-pointer overflow-hidden"
      onClick={() => navigate(`/item/${item.id}`)}
    >
      {/* Photo strip */}
      {item.photos && item.photos.length > 0 && (
        <div className="flex h-36 overflow-hidden">
          {item.photos.slice(0, 3).map((photo, i) => (
            <img
              key={i}
              src={photo}
              alt=""
              className="h-full flex-1 object-cover transition-transform duration-300 group-hover:scale-105"
              style={{ maxWidth: `${100 / Math.min(item.photos.length, 3)}%` }}
            />
          ))}
          {item.photos.length > 3 && (
            <div className="flex h-full w-12 items-center justify-center bg-muted text-xs font-medium text-muted-foreground">
              +{item.photos.length - 3}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-1 flex-col p-4">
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
          <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-primary"
              onClick={(e) => { e.stopPropagation(); navigate(`/item/${item.id}`); }}
            >
              <Eye className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-destructive"
              onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Price info */}
        {item.articlePrice > 0 && (
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-lg font-bold text-foreground">
              {formatCurrency(totalPrice)}
            </span>
            {item.quantity > 1 && (
              <span className="text-xs text-muted-foreground">
                ({formatCurrency(item.articlePrice)} × {item.quantity})
              </span>
            )}
          </div>
        )}

        {/* Meta row */}
        <div className="mt-auto pt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {item.quantity > 0 && !item.articlePrice && (
            <span className="font-medium">Qty: <span className="text-foreground">{item.quantity}</span></span>
          )}
          {item.date && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {new Date(item.date).toLocaleDateString()}
            </span>
          )}
          {item.location && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {item.location}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
