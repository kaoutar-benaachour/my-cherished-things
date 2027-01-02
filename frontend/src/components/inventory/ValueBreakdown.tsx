import { ChevronDown } from "lucide-react";
import { formatCurrency, type InventoryItem } from "@/lib/inventory";
import { totalValue, valueBy, type ValueGroup } from "@/lib/insights";
import { useStoredState } from "@/hooks/useStoredState";

const isBoolean = (value: unknown): value is boolean => typeof value === "boolean";

/** Where the value of the inventory sits, by category and by location. */
export function ValueBreakdown({ items }: { items: InventoryItem[] }) {
  // Starts closed on phones, where it would push the items off the screen.
  const [open, setOpen] = useStoredState("showValueBreakdown", window.innerWidth >= 768, isBoolean);
  const total = totalValue(items);
  if (total <= 0) return null;

  const unpriced = items.filter((item) => item.articlePrice <= 0).length;

  return (
    <section className="rounded-lg bg-card shadow-card">
      <h2 className="font-body text-sm font-semibold">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="flex w-full items-center justify-between rounded-lg p-4 text-foreground"
        >
          Value breakdown
          <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </h2>
      {open && (
        <div className="px-4 pb-4">
          <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
            <Bars title="By category" groups={valueBy(items, "category")} total={total} />
            <Bars title="By location" groups={valueBy(items, "location")} total={total} />
          </div>
          {unpriced > 0 && (
            <p className="mt-4 text-xs text-muted-foreground">
              {unpriced} {unpriced === 1 ? "item has" : "items have"} no price and {unpriced === 1 ? "counts" : "count"} as $0.
            </p>
          )}
        </div>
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
              <span className="min-w-0 truncate text-foreground" title={group.label}>{group.label}</span>
              <span className="shrink-0 font-medium tabular-nums text-foreground">{formatCurrency(group.value)}</span>
            </div>
            <div aria-hidden="true" className="my-1 h-2">
              <div className="h-full rounded-r bg-primary" style={{ width: `${(group.value / largest) * 100}%` }} />
            </div>
            <p className="text-xs text-muted-foreground">
              {share(group.value, total)} of total, {group.count} {group.count === 1 ? "item" : "items"}
            </p>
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
