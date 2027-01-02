import { useLocation, useNavigate, useParams } from "react-router-dom";
import { formatCurrency, formatDate } from "@/lib/inventory";
import { useInventory } from "@/hooks/useInventory";
import { Button } from "@/components/ui/button";
import { EditItemDialog } from "@/components/inventory/EditItemDialog";
import { DeleteItemDialog } from "@/components/inventory/DeleteItemDialog";
import { CategoryIcon } from "@/components/inventory/CategoryIcon";
import { PhotoGallery } from "@/components/inventory/PhotoGallery";
import { LoadStatus } from "@/components/inventory/LoadStatus";
import { ArrowLeft, MapPin, Calendar, Clock, Building2, Phone, Hash, Tag, Trash2, Package } from "lucide-react";
import { motion } from "framer-motion";

const ItemDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  // Returns to the page the user came from. "default" means the item was opened directly by its link.
  const goBack = () => (location.key === "default" ? navigate("/") : navigate(-1));
  const { allItems, isLoading, loadError, reload, remove, update } = useInventory();

  const item = allItems.find((i) => i.id === id);

  if (isLoading || loadError) {
    return (
      <div className="min-h-screen bg-background">
        <LoadStatus error={loadError} onRetry={reload} />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background">
        <Package className="mb-4 h-16 w-16 text-muted-foreground" />
        <h2 className="font-display text-xl text-foreground">Item not found</h2>
        <p className="mt-1 text-sm text-muted-foreground">This item may have been deleted.</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/")}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Inventory
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Button variant="ghost" size="sm" onClick={goBack} className="gap-2 text-muted-foreground">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <div className="flex items-center gap-2">
            <EditItemDialog item={item} onUpdate={update} />
            <DeleteItemDialog item={item} onDelete={remove} onDeleted={() => navigate("/")}>
              <Button variant="outline" size="sm" className="gap-2 text-destructive hover:bg-destructive hover:text-destructive-foreground">
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </Button>
            </DeleteItemDialog>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="grid items-start gap-8 lg:grid-cols-[3fr_2fr]"
        >
          <PhotoGallery item={item} />

          <div className="space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">
                <CategoryIcon category={item.category} className="h-3.5 w-3.5" /> {item.category}
              </span>
              <h1 className="mt-3 break-words font-display text-3xl text-foreground sm:text-4xl">{item.name}</h1>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                {item.articlePrice > 0 ? formatCurrency(item.articlePrice) : "No price yet"}
              </p>
            </div>

            {item.notes && <p className="whitespace-pre-wrap break-words leading-relaxed text-foreground">{item.notes}</p>}

            <div className="divide-y rounded-xl border bg-card px-5 shadow-card">
              {item.location && <DetailRow icon={MapPin} label="Location" value={item.location} />}
              {item.date && <DetailRow icon={Calendar} label="Date" value={formatDate(item.date)} />}
              {item.reference && <DetailRow icon={Tag} label="Reference" value={item.reference} />}
              {item.clientCompany && <DetailRow icon={Building2} label="Company" value={item.clientCompany} />}
              {item.clientCode && <DetailRow icon={Hash} label="Client code" value={item.clientCode} />}
              {item.clientPhone && <DetailRow icon={Phone} label="Phone" value={item.clientPhone} />}
              <DetailRow icon={Clock} label="Added" value={new Date(item.createdAt).toLocaleDateString("en-US", { dateStyle: "medium" })} />
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
};

function DetailRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <span className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
        <Icon className="h-4 w-4" /> {label}
      </span>
      <span className="min-w-0 break-words text-right text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}

export default ItemDetail;
