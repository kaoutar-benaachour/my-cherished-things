import { Link } from "react-router-dom";
import { FileText } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { CategoryIcon } from "@/components/inventory/CategoryIcon";
import { EmptyState } from "@/components/inventory/EmptyState";
import { LoadStatus } from "@/components/inventory/LoadStatus";
import { StatsBar } from "@/components/inventory/StatsBar";
import { ValueBreakdown } from "@/components/inventory/ValueBreakdown";
import { Button } from "@/components/ui/button";
import { useInventory } from "@/hooks/useInventory";
import { sortItems } from "@/lib/insights";
import { formatCurrency, type InventoryItem } from "@/lib/inventory";

const Dashboard = () => {
  const { allItems, stats, isLoading, loadError, reload, add, resetDemo } = useInventory();

  return (
    <div className="min-h-screen bg-background">
      <AppHeader onAdd={add} onResetDemo={resetDemo} />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-2xl text-foreground sm:text-3xl">Dashboard</h1>
          {allItems.length > 0 && (
            <Button asChild variant="outline" className="gap-2">
              <Link to="/report"><FileText className="h-4 w-4" /> Insurance report</Link>
            </Button>
          )}
        </div>
        {isLoading || loadError ? (
          <LoadStatus error={loadError} onRetry={reload} />
        ) : allItems.length === 0 ? (
          <EmptyState hasFilter={false} />
        ) : (
          <>
            <StatsBar {...stats} />
            <ValueBreakdown items={allItems} />
            <MostValuable items={allItems} />
          </>
        )}
      </main>
    </div>
  );
};

function MostValuable({ items }: { items: InventoryItem[] }) {
  const top = sortItems(items, "priceHigh").filter((item) => item.articlePrice > 0).slice(0, 5);
  if (top.length === 0) return null;

  return (
    <section className="rounded-lg bg-card p-5 shadow-card">
      <h2 className="font-body text-sm font-semibold text-foreground">Most valuable items</h2>
      <ul className="mt-2 divide-y" aria-label="Most valuable items">
        {top.map((item) => (
          <li key={item.id}>
            <Link to={`/item/${item.id}`} className="group flex items-center gap-3 py-3">
              {item.photos[0] ? (
                <img src={item.photos[0].url} alt="" className="h-11 w-14 shrink-0 rounded-md object-cover" />
              ) : (
                <span className="flex h-11 w-14 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
                  <CategoryIcon category={item.category} className="h-5 w-5" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-foreground group-hover:underline">{item.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {[item.category, item.location].filter(Boolean).join(", ")}
                </span>
              </span>
              <span className="shrink-0 text-sm font-medium tabular-nums text-foreground">{formatCurrency(item.articlePrice)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default Dashboard;
