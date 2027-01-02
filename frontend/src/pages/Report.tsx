import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { format, isValid, parseISO } from "date-fns";
import { ArrowLeft, FileSpreadsheet, Loader2, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadStatus } from "@/components/inventory/LoadStatus";
import { useAuth } from "@/contexts/AuthContext";
import { useInventory } from "@/hooks/useInventory";
import { downloadCsv } from "@/lib/csv";
import { sortItems, totalValue, valueBy } from "@/lib/insights";
import { formatCurrency, type InventoryItem } from "@/lib/inventory";

const PHOTOS_PER_ITEM = 3;

const formatDate = (date: string) => {
  const parsed = parseISO(date);
  return isValid(parsed) ? format(parsed, "MMMM d, yyyy") : date;
};

/** Waits for the photos, so none are missing from the PDF. Gives up after 10 seconds. */
async function photosReady(container: HTMLElement | null) {
  const images = Array.from(container?.querySelectorAll("img") ?? []);
  await Promise.race([
    Promise.allSettled(images.map((image) => image.decode?.())),
    new Promise((resolve) => setTimeout(resolve, 10_000)),
  ]);
}

const Report = () => {
  const { allItems, isLoading, loadError, reload } = useInventory();
  const { user, isDemo } = useAuth();
  const [preparing, setPreparing] = useState(false);
  const reportRef = useRef<HTMLElement>(null);
  const [today] = useState(() => new Date());
  const fileName = `inventory-report-${format(today, "yyyy-MM-dd")}`;

  // Browsers suggest the page title as the PDF's file name.
  useEffect(() => {
    const previous = document.title;
    document.title = fileName;
    return () => {
      document.title = previous;
    };
  }, [fileName]);

  const handlePrint = async () => {
    setPreparing(true);
    await photosReady(reportRef.current);
    setPreparing(false);
    window.print();
  };

  const items = sortItems(allItems, "priceHigh");
  const categories = valueBy(items, "category", Infinity);
  const unpriced = items.filter((item) => item.articlePrice <= 0).length;
  const ready = !isLoading && !loadError;

  return (
    <div className="min-h-screen bg-background print:bg-white">
      <header className="border-b bg-card print:hidden">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-6">
          <Button asChild variant="ghost" size="sm" className="gap-2 text-muted-foreground">
            <Link to="/"><ArrowLeft className="h-4 w-4" /> Back</Link>
          </Button>
          {ready && items.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" className="gap-2" onClick={() => downloadCsv(items, `${fileName}.csv`)}>
                <FileSpreadsheet className="h-4 w-4" /> Download CSV
              </Button>
              <Button size="sm" className="gap-2" onClick={handlePrint} disabled={preparing}>
                {preparing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}
                {preparing ? "Loading photos…" : "Print or save as PDF"}
              </Button>
            </div>
          )}
        </div>
      </header>

      {!ready ? (
        <LoadStatus error={loadError} onRetry={reload} />
      ) : items.length === 0 ? (
        <p className="py-20 text-center text-sm text-muted-foreground">Add some items first, then come back for your report.</p>
      ) : (
        <main ref={reportRef} className="mx-auto max-w-4xl px-4 py-8 sm:px-6 print:max-w-none print:p-0">
          <h1 className="font-display text-3xl text-foreground">Home inventory report</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isDemo ? "Sample data" : user?.email}, {format(today, "MMMM d, yyyy")}
          </p>

          <table className="mt-6 w-full text-sm">
            <caption className="sr-only">Value by category</caption>
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th scope="col" className="py-2 font-medium">Category</th>
                <th scope="col" className="py-2 text-right font-medium">Items</th>
                <th scope="col" className="py-2 text-right font-medium">Value</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {categories.map((group) => (
                <tr key={group.label} className="border-b">
                  <td className="py-2">{group.label}</td>
                  <td className="py-2 text-right">{group.count}</td>
                  <td className="py-2 text-right">{formatCurrency(group.value)}</td>
                </tr>
              ))}
              <tr className="font-bold">
                <td className="py-2">Total</td>
                <td className="py-2 text-right">{items.length}</td>
                <td className="py-2 text-right">{formatCurrency(totalValue(items))}</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-2 text-xs text-muted-foreground">
            Values were entered by the owner and are not a professional appraisal.
            {unpriced > 0 && ` ${unpriced} ${unpriced === 1 ? "item has" : "items have"} no value recorded.`}
          </p>

          {categories.map((group) => (
            <section key={group.label} className="mt-8">
              <h2 className="break-after-avoid border-b pb-2 font-display text-xl text-foreground">{group.label}</h2>
              {items
                .filter((item) => item.category.trim().toLowerCase() === group.label.toLowerCase())
                .map((item) => <ReportItem key={item.id} item={item} />)}
            </section>
          ))}
        </main>
      )}
    </div>
  );
};

function ReportItem({ item }: { item: InventoryItem }) {
  const details = [
    ["Date", item.date && formatDate(item.date)],
    ["Location", item.location],
    ["Reference", item.reference],
  ].filter(([, value]) => value);
  const photos = item.photos.slice(0, PHOTOS_PER_ITEM);

  return (
    <article className="break-inside-avoid border-b py-4">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="min-w-0 break-words font-body font-semibold text-foreground">{item.name}</h3>
        <span className="shrink-0 font-semibold tabular-nums text-foreground">
          {item.articlePrice > 0 ? formatCurrency(item.articlePrice) : "No value recorded"}
        </span>
      </div>
      {details.length > 0 && (
        <dl className="mt-1 flex flex-wrap gap-x-6 gap-y-1 text-sm">
          {details.map(([label, value]) => (
            <div key={label} className="flex gap-1.5">
              <dt className="text-muted-foreground">{label}:</dt>
              <dd className="text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {item.notes && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-foreground">{item.notes}</p>}
      {photos.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {photos.map((photo, i) => (
            <img key={photo.id} src={photo.url} alt={`${item.name}, photo ${i + 1}`} className="h-36 max-w-full rounded border object-contain" />
          ))}
        </div>
      )}
      {item.photos.length > photos.length && (
        <p className="mt-1 text-xs text-muted-foreground">Showing {photos.length} of {item.photos.length} photos.</p>
      )}
    </article>
  );
}

export default Report;
