import { useInventory } from "@/hooks/useInventory";
import { StatsBar } from "@/components/inventory/StatsBar";
import { SearchAndFilter } from "@/components/inventory/SearchAndFilter";
import { AddItemDialog } from "@/components/inventory/AddItemDialog";
import { ItemCard } from "@/components/inventory/ItemCard";
import { EmptyState } from "@/components/inventory/EmptyState";
import { ValueBreakdown } from "@/components/inventory/ValueBreakdown";
import { LoadStatus } from "@/components/inventory/LoadStatus";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { FileText, LogOut, LayoutGrid, List, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { formatCurrency } from "@/lib/inventory";
import { SORT_OPTIONS, totalValue, type SortKey } from "@/lib/insights";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const Index = () => {
  const {
    items,
    allItems,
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
    stats,
    add,
    remove,
    resetDemo,
  } = useInventory();
  const { logout, user, isDemo } = useAuth();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  return (
    <div className="min-h-screen bg-background">
      {/* Professional header */}
      <header className="border-b bg-card shadow-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground font-display text-lg">
              I
            </div>
            <div className="min-w-0">
              <h1 className="truncate font-display text-xl text-foreground leading-tight">Inventory Manager</h1>
              <p className="hidden truncate text-xs text-muted-foreground sm:block">{isDemo ? "Explore with sample inventory" : user?.email}</p>
            </div>
          </div>
          {/* On phones the buttons show icons only; their names stay for screen readers. */}
          <div className="flex shrink-0 items-center gap-2">
            {isDemo && <Button variant="outline" size="sm" onClick={resetDemo} className="gap-2" aria-label="Reset demo"><RotateCcw className="h-4 w-4" /><span className="hidden sm:inline">Reset demo</span></Button>}
            {isDemo && <span className="hidden rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground sm:inline">Demo mode</span>}
            <AddItemDialog onAdd={add} />
            <Button variant="ghost" size="icon" onClick={logout} title="Sign out" aria-label="Sign out" className="text-muted-foreground">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {/* Left out until the items have loaded, so it never shows a false $0. */}
        {!isLoading && !loadError && (
          <>
            <StatsBar
              totalItems={stats.totalItems}
              categories={stats.categories}
              totalValue={stats.totalValue}
            />
            <ValueBreakdown items={allItems} />
          </>
        )}

        <div className="flex items-center justify-between gap-4">
          <div className="flex-1">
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
          <div className="hidden sm:flex items-center rounded-lg border bg-card p-1">
            <Button
              variant={viewMode === "grid" ? "secondary" : "ghost"}
              size="icon"
              className="h-8 w-8"
              onClick={() => setViewMode("grid")}
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "secondary" : "ghost"}
              size="icon"
              className="h-8 w-8"
              onClick={() => setViewMode("list")}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="w-full text-sm text-muted-foreground sm:mr-auto sm:w-auto" aria-live="polite">
              {items.length} item{items.length !== 1 ? "s" : ""}, {formatCurrency(totalValue(items))}
            </p>
            <Button asChild variant="outline" className="flex-1 gap-2 sm:flex-none">
              <Link to="/report"><FileText className="h-4 w-4" /> Report</Link>
            </Button>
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
