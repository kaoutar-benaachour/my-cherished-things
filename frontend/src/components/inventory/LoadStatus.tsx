import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Shown in place of the items while they load, or when loading failed. */
export function LoadStatus({ error, onRetry }: { error: Error | null; onRetry: () => void }) {
  if (!error) {
    return (
      <div role="status" className="flex items-center justify-center gap-2 py-20 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading your items…
      </div>
    );
  }
  return (
    <div role="alert" className="flex flex-col items-center justify-center py-20 text-center">
      <h3 className="font-display text-lg text-foreground">Could not load your items</h3>
      <p className="mt-1 max-w-xs text-sm text-muted-foreground">{error.message}</p>
      <Button variant="outline" className="mt-4" onClick={onRetry}>Try again</Button>
    </div>
  );
}
