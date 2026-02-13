import { InventoryItem, CATEGORY_ICONS, formatCurrency } from "@/lib/inventory";
import { Trash2, MapPin, Calendar, Building2, Phone, Hash, Tag } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

interface ItemCardProps {
  item: InventoryItem;
  onDelete: (id: string) => void;
  index: number;
}

export function ItemCard({ item, onDelete, index }: ItemCardProps) {
  const emoji = CATEGORY_ICONS[item.category] || "📦";
  const totalPrice = item.articlePrice * item.quantity;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.03, duration: 0.2 }}
      className="group relative flex flex-col rounded-lg border bg-card shadow-card transition-shadow hover:shadow-card-hover overflow-hidden"
    >
      {/* Photo strip */}
      {item.photos && item.photos.length > 0 && (
        <div className="flex h-32 overflow-hidden">
          {item.photos.slice(0, 3).map((photo, i) => (
            <img
              key={i}
              src={photo}
              alt=""
              className="h-full flex-1 object-cover"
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

      <div className="flex flex-col p-4">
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
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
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
          {item.reference && (
            <span className="flex items-center gap-1">
              <Tag className="h-3 w-3" />
              {item.reference}
            </span>
          )}
        </div>

        {/* Client info */}
        {(item.clientCompany || item.clientCode || item.clientPhone) && (
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded bg-muted/50 px-2 py-1.5 text-xs text-muted-foreground">
            {item.clientCompany && (
              <span className="flex items-center gap-1">
                <Building2 className="h-3 w-3" />
                {item.clientCompany}
              </span>
            )}
            {item.clientCode && (
              <span className="flex items-center gap-1">
                <Hash className="h-3 w-3" />
                {item.clientCode}
              </span>
            )}
            {item.clientPhone && (
              <span className="flex items-center gap-1">
                <Phone className="h-3 w-3" />
                {item.clientPhone}
              </span>
            )}
          </div>
        )}

        {item.notes && (
          <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{item.notes}</p>
        )}
      </div>
    </motion.div>
  );
}
