import { Package } from "lucide-react";
import { motion } from "framer-motion";

export function EmptyState({ hasFilter }: { hasFilter: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-center py-20 text-center"
    >
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent">
        <Package className="h-8 w-8 text-accent-foreground" />
      </div>
      <h3 className="font-display text-lg text-foreground">
        {hasFilter ? "No items match" : "No items yet"}
      </h3>
      <p className="mt-1 max-w-xs text-sm text-muted-foreground">
        {hasFilter
          ? "Try adjusting your search or filter."
          : "Click \"Add Item\" to start cataloging your belongings."}
      </p>
    </motion.div>
  );
}
