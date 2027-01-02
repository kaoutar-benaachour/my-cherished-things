import { useState } from "react";
import { Loader2 } from "lucide-react";
import { InventoryItem } from "@/lib/inventory";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface DeleteItemDialogProps {
  item: InventoryItem;
  onDelete: (id: string) => Promise<unknown>;
  onDeleted?: () => void;
  /** The button that opens the dialog. */
  children: React.ReactNode;
}

export function DeleteItemDialog({ item, onDelete, onDeleted, children }: DeleteItemDialogProps) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { toast } = useToast();

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(item.id);
      setOpen(false);
      toast({ title: "Item deleted", description: `${item.name} has been removed.` });
      onDeleted?.();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Could not delete the item",
        description: error instanceof Error ? error.message : "Try again in a moment.",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    // React passes clicks inside the dialog up to the item card, which would open the item.
    <span className="contents" onClick={(e) => e.stopPropagation()}>
      <AlertDialog open={open} onOpenChange={(next) => !deleting && setOpen(next)}>
        <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {item.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the item and its photos. You cannot undo it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <Button variant="destructive" className="gap-2" onClick={handleDelete} disabled={deleting}>
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              {deleting ? "Deleting…" : "Delete item"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </span>
  );
}
