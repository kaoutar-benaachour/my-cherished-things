import { useParams, useNavigate } from "react-router-dom";
import { CATEGORY_ICONS, formatCurrency } from "@/lib/inventory";
import { useInventory } from "@/hooks/useInventory";
import { Button } from "@/components/ui/button";
import { EditItemDialog } from "@/components/inventory/EditItemDialog";
import { DeleteItemDialog } from "@/components/inventory/DeleteItemDialog";
import { LoadStatus } from "@/components/inventory/LoadStatus";
import { ArrowLeft, MapPin, Calendar, Building2, Phone, Hash, Tag, Trash2, Package } from "lucide-react";
import { motion } from "framer-motion";

const ItemDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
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

  const emoji = CATEGORY_ICONS[item.category] || "📦";

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <Button variant="ghost" size="sm" onClick={() => navigate("/")} className="gap-2 text-muted-foreground">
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

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          {/* Photo gallery */}
          {item.photos && item.photos.length > 0 && (
            <div className="mb-8 overflow-hidden rounded-xl border bg-card shadow-card">
              {item.photos.length === 1 ? (
                <img src={item.photos[0].url} alt={item.name} className="max-h-[500px] w-full object-contain bg-muted/30" />
              ) : (
                <div className="grid grid-cols-2 gap-0.5 sm:grid-cols-3">
                  {item.photos.map((photo) => (
                    <img key={photo.id} src={photo.url} alt="" className="h-48 w-full object-contain bg-muted/30 sm:h-64" />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Title section */}
          <div className="mb-8">
            <div className="flex items-center gap-3">
              <span className="text-4xl">{emoji}</span>
              <div>
                <h1 className="font-display text-3xl text-foreground">{item.name}</h1>
                <span className="mt-1 inline-block rounded-md bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">
                  {item.category}
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            {/* Pricing card */}
            <div className="rounded-xl border bg-card p-6 shadow-card">
              <h2 className="mb-4 font-display text-sm uppercase tracking-wider text-muted-foreground">Pricing</h2>
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-muted-foreground">Price</span>
                <span className="text-2xl font-bold text-primary">{formatCurrency(item.articlePrice)}</span>
              </div>
            </div>

            {/* Details card */}
            <div className="rounded-xl border bg-card p-6 shadow-card">
              <h2 className="mb-4 font-display text-sm uppercase tracking-wider text-muted-foreground">Details</h2>
              <div className="space-y-3">
                {item.date && (
                  <DetailRow icon={Calendar} label="Date" value={new Date(item.date).toLocaleDateString()} />
                )}
                {item.location && <DetailRow icon={MapPin} label="Location" value={item.location} />}
                {item.reference && <DetailRow icon={Tag} label="Reference" value={item.reference} />}
                {!item.date && !item.location && !item.reference && (
                  <p className="text-sm text-muted-foreground italic">No details provided.</p>
                )}
              </div>
            </div>

            {/* Client card */}
            {(item.clientCompany || item.clientCode || item.clientPhone) && (
              <div className="rounded-xl border bg-card p-6 shadow-card">
                <h2 className="mb-4 font-display text-sm uppercase tracking-wider text-muted-foreground">Client Information</h2>
                <div className="space-y-3">
                  {item.clientCompany && <DetailRow icon={Building2} label="Company" value={item.clientCompany} />}
                  {item.clientCode && <DetailRow icon={Hash} label="Client Code" value={item.clientCode} />}
                  {item.clientPhone && <DetailRow icon={Phone} label="Phone" value={item.clientPhone} />}
                </div>
              </div>
            )}

            {/* Notes card */}
            {item.notes && (
              <div className="rounded-xl border bg-card p-6 shadow-card">
                <h2 className="mb-4 font-display text-sm uppercase tracking-wider text-muted-foreground">Notes</h2>
                <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">{item.notes}</p>
              </div>
            )}
          </div>

          {/* Metadata */}
          <div className="mt-8 text-center text-xs text-muted-foreground">
            Added on {new Date(item.createdAt).toLocaleDateString()} at {new Date(item.createdAt).toLocaleTimeString()}
          </div>
        </motion.div>
      </main>
    </div>
  );
};

function DetailRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="h-4 w-4" /> {label}
      </span>
      <span className="text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}

export default ItemDetail;
