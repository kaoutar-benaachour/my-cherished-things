import { Loader2, Search, Sparkles, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { describeFilters, type SearchFilters } from "@/lib/searchFilters";

interface SearchAndFilterProps {
  search: string;
  onSearchChange: (value: string) => void;
  categories: string[];
  categoryFilter: string;
  onCategoryChange: (value: string) => void;
  aiSearch: { query: string; filters: SearchFilters } | null;
  aiPending: boolean;
  aiError: string;
  onAiSearch: (query: string) => void;
  onClearAiSearch: () => void;
}

export function SearchAndFilter({
  search,
  onSearchChange,
  categories,
  categoryFilter,
  onCategoryChange,
  aiSearch,
  aiPending,
  aiError,
  onAiSearch,
  onClearAiSearch,
}: SearchAndFilterProps) {
  const runAiSearch = () => {
    if (search.trim() && !aiPending) onAiSearch(search);
  };
  const labels = aiSearch ? describeFilters(aiSearch.filters) : [];

  return (
    <div className="space-y-3">
      {/* The chips get their own row until the screen is wide enough for both. */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <div className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && runAiSearch()}
              placeholder='Search, or ask: "electronics in the office over $200"'
              aria-label="Search items"
              className="pl-9"
            />
          </div>
          <Button
              type="button"
              variant="outline"
              className="gap-2"
              onClick={runAiSearch}
              disabled={!search.trim() || aiPending}
            >
              {aiPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              <span className="hidden sm:inline">AI search</span>
              <span className="sr-only sm:hidden">AI search</span>
          </Button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => onCategoryChange(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                categoryFilter === cat
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground hover:bg-accent"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {aiError && <p className="text-sm text-destructive">{aiError}</p>}

      {aiSearch && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs" aria-label="AI search filters">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          <span className="text-muted-foreground">"{aiSearch.query}":</span>
          {labels.length > 0 ? (
            labels.map((label) => (
              <span key={label} className="rounded-full bg-accent px-2.5 py-1 font-medium text-accent-foreground">
                {label}
              </span>
            ))
          ) : (
            <span className="text-muted-foreground">no filters found, showing everything</span>
          )}
          <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2" onClick={onClearAiSearch}>
            <X className="h-3.5 w-3.5" />
            Clear
          </Button>
        </div>
      )}
    </div>
  );
}
