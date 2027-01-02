import { formatCurrency, type InventoryItem } from "@/lib/inventory";
import { totalValue, valueBy, type ValueGroup } from "@/lib/insights";

/** Where the value of the inventory sits, by category and by location. */
export function ValueBreakdown({ items }: { items: InventoryItem[] }) {
  const total = totalValue(items);
  if (total <= 0) return null;

  const unpriced = items.filter((item) => item.articlePrice <= 0).length;

  return (
    <section className="rounded-lg bg-card p-5 shadow-card">
      <h2 className="mb-4 font-body text-sm font-semibold text-foreground">Where the value is</h2>
      <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
        <Bars title="By category" groups={valueBy(items, "category")} total={total} />
        <Bars title="By location" groups={valueBy(items, "location")} total={total} />
      </div>
      {unpriced > 0 && (
        <p className="mt-4 text-xs text-muted-foreground">
          {unpriced} {unpriced === 1 ? "item has" : "items have"} no price and {unpriced === 1 ? "counts" : "count"} as $0.
        </p>
      )}
    </section>
  );
}

// Every number is written next to its bar, so nothing depends on color or hover.
function Bars({ title, groups, total }: { title: string; groups: ValueGroup[]; total: number }) {
  const largest = Math.max(...groups.map((group) => group.value));

  return (
    <div>
      <h3 className="mb-3 font-body text-xs font-medium text-muted-foreground">{title}</h3>
      <ul className="space-y-3" aria-label={`Value ${title.toLowerCase()}`}>
        {groups.map((group) => (
          <li key={group.label}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate text-foreground" title={group.label}>
                {group.label}{" "}
                <span className="text-xs text-muted-foreground">{group.count} {group.count === 1 ? "item" : "items"}</span>
              </span>
              <span className="shrink-0 tabular-nums">
                <span className="text-xs text-muted-foreground">{share(group.value, total)}</span>{" "}
                <span className="font-medium text-foreground">{formatCurrency(group.value)}</span>
              </span>
            </div>
            <div aria-hidden="true" className="mt-1 h-2">
              <div className="h-full rounded-r bg-primary" style={{ width: `${(group.value / largest) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function share(value: number, total: number): string {
  const percent = (value / total) * 100;
  return percent > 0 && percent < 1 ? "Under 1%" : `${Math.round(percent)}%`;
}
