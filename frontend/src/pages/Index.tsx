import { AppHeader } from "@/components/AppHeader";
import { useInventory } from "@/hooks/useInventory";
import { SearchAndFilter } from "@/components/inventory/SearchAndFilter";
import { ItemCard } from "@/components/inventory/ItemCard";
import { EmptyState } from "@/components/inventory/EmptyState";
import { LoadStatus } from "@/components/inventory/LoadStatus";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { LayoutGrid, List } from "lucide-react";
import { useState } from "react";
import { formatCurrency } from "@/lib/inventory";
import { SORT_OPTIONS, totalValue, type SortKey } from "@/lib/insights";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const Index = () => {
  const {
    items,
    isLoading,
    loadError,
    reload,
    search,
    setSearch,
    categoryFilter,
    setCategoryFilter,
    sort,
    setSort,
    aiSearch,
    runAiSearch,
    clearAiSearch,
    aiSearchPending,
    aiSearchError,
    categories,
    add,
    remove,
    resetDemo,
  } = useInventory();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  return (
    <div className="min-h-screen bg-background">
      <AppHeader onAdd={add} onResetDemo={resetDemo} />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <div>
          <h1 className="sr-only">Items</h1>
          <SearchAndFilter
            search={search}
            onSearchChange={setSearch}
            categories={categories}
            categoryFilter={categoryFilter}
            onCategoryChange={setCategoryFilter}
            aiSearch={aiSearch}
            aiPending={aiSearchPending}
            aiError={aiSearchError}
            onAiSearch={runAiSearch}
            onClearAiSearch={clearAiSearch}
          />
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-3">
            <p className="mr-auto text-sm text-muted-foreground" aria-live="polite">
              {items.length} item{items.length !== 1 ? "s" : ""}, {formatCurrency(totalValue(items))}
            </p>
            <Select value={sort} onValueChange={(value) => setSort(value as SortKey)}>
              <SelectTrigger className="w-48 shrink-0" aria-label="Sort items">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(SORT_OPTIONS).map(([key, label]) => (
                  <SelectItem key={key} value={key}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="hidden sm:flex items-center rounded-lg border bg-card p-1">
              <Button
                variant={viewMode === "grid" ? "secondary" : "ghost"}
                size="icon"
                className="h-8 w-8"
                onClick={() => setViewMode("grid")}
                aria-label="Grid view"
                aria-pressed={viewMode === "grid"}
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "secondary" : "ghost"}
                size="icon"
                className="h-8 w-8"
                onClick={() => setViewMode("list")}
                aria-label="List view"
                aria-pressed={viewMode === "list"}
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {isLoading || loadError ? (
          <LoadStatus error={loadError} onRetry={reload} />
        ) : items.length === 0 ? (
          <EmptyState hasFilter={!!search || categoryFilter !== "All" || !!aiSearch} />
        ) : (
          <motion.div
            layout
            className={
              viewMode === "grid"
                ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                : "flex flex-col gap-3"
            }
          >
            <AnimatePresence mode="popLayout">
              {items.map((item, i) => (
                <ItemCard key={item.id} item={item} onDelete={remove} index={i} view={viewMode} />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default Index;
