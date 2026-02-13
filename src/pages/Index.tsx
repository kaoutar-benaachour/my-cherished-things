import { useInventory } from "@/hooks/useInventory";
import { StatsBar } from "@/components/inventory/StatsBar";
import { SearchAndFilter } from "@/components/inventory/SearchAndFilter";
import { AddItemDialog } from "@/components/inventory/AddItemDialog";
import { ItemCard } from "@/components/inventory/ItemCard";
import { EmptyState } from "@/components/inventory/EmptyState";
import { AnimatePresence, motion } from "framer-motion";

const Index = () => {
  const {
    items,
    search,
    setSearch,
    categoryFilter,
    setCategoryFilter,
    categories,
    stats,
    add,
    remove,
  } = useInventory();

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
          <div>
            <h1 className="font-display text-2xl text-foreground">My Inventory</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Keep track of everything you own
            </p>
          </div>
          <AddItemDialog onAdd={add} />
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
        <StatsBar
          totalItems={stats.totalItems}
          totalQuantity={stats.totalQuantity}
          categories={stats.categories}
        />

        <SearchAndFilter
          search={search}
          onSearchChange={setSearch}
          categories={categories}
          categoryFilter={categoryFilter}
          onCategoryChange={setCategoryFilter}
        />

        {items.length === 0 ? (
          <EmptyState hasFilter={!!search || categoryFilter !== "All"} />
        ) : (
          <motion.div
            layout
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          >
            <AnimatePresence mode="popLayout">
              {items.map((item, i) => (
                <ItemCard key={item.id} item={item} onDelete={remove} index={i} />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default Index;
