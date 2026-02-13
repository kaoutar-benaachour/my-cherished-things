import { Package, Layers, Tag } from "lucide-react";
import { motion } from "framer-motion";

interface StatsBarProps {
  totalItems: number;
  totalQuantity: number;
  categories: number;
}

const stats = [
  { key: "items", label: "Items", icon: Package },
  { key: "quantity", label: "Total Qty", icon: Layers },
  { key: "categories", label: "Categories", icon: Tag },
] as const;

export function StatsBar({ totalItems, totalQuantity, categories }: StatsBarProps) {
  const values = { items: totalItems, quantity: totalQuantity, categories };

  return (
    <div className="grid grid-cols-3 gap-3">
      {stats.map((stat, i) => (
        <motion.div
          key={stat.key}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.08 }}
          className="flex items-center gap-3 rounded-lg bg-card p-4 shadow-card"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent">
            <stat.icon className="h-5 w-5 text-accent-foreground" />
          </div>
          <div>
            <p className="text-2xl font-bold leading-none text-foreground">
              {values[stat.key]}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">{stat.label}</p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
