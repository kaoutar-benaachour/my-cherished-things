import { useState, useRef } from "react";
import { InventoryItem, CATEGORIES, formatCurrency } from "@/lib/inventory";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Pencil, ImagePlus, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface EditItemDialogProps {
  item: InventoryItem;
  onUpdate: (updates: Partial<Omit<InventoryItem, "id" | "createdAt">>) => void;
}

export function EditItemDialog({ item, onUpdate }: EditItemDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(item.name);
  const [category, setCategory] = useState(item.category);
  const [quantity, setQuantity] = useState(String(item.quantity));
  const [location, setLocation] = useState(item.location);
  const [notes, setNotes] = useState(item.notes);
  const [photos, setPhotos] = useState<string[]>(item.photos);
  const [date, setDate] = useState(item.date);
  const [clientCompany, setClientCompany] = useState(item.clientCompany);
  const [reference, setReference] = useState(item.reference);
  const [articlePrice, setArticlePrice] = useState(String(item.articlePrice || ""));
  const [clientCode, setClientCode] = useState(item.clientCode);
  const [clientPhone, setClientPhone] = useState(item.clientPhone);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const qty = Math.max(1, parseInt(quantity) || 1);
  const price = parseFloat(articlePrice) || 0;
  const totalPrice = price * qty;

  // Reset to current item values when opening
  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      setName(item.name);
      setCategory(item.category);
      setQuantity(String(item.quantity));
      setLocation(item.location);
      setNotes(item.notes);
      setPhotos([...item.photos]);
      setDate(item.date);
      setClientCompany(item.clientCompany);
      setReference(item.reference);
      setArticlePrice(String(item.articlePrice || ""));
      setClientCode(item.clientCode);
      setClientPhone(item.clientPhone);
    }
    setOpen(isOpen);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = () => setPhotos((prev) => [...prev, reader.result as string]);
      reader.readAsDataURL(file);
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removePhoto = (index: number) => setPhotos((prev) => prev.filter((_, i) => i !== index));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onUpdate({
      name: name.trim(),
      category,
      quantity: qty,
      location: location.trim(),
      notes: notes.trim(),
      photos,
      date,
      clientCompany: clientCompany.trim(),
      reference: reference.trim(),
      articlePrice: price,
      clientCode: clientCode.trim(),
      clientPhone: clientPhone.trim(),
    });
    toast({ title: "Item updated", description: `${name.trim()} has been saved.` });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Pencil className="h-3.5 w-3.5" /> Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">Edit Item</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Photos */}
          <div className="space-y-2">
            <Label>Photos</Label>
            <div className="flex flex-wrap gap-2">
              {photos.map((photo, i) => (
                <div key={i} className="relative h-16 w-16 overflow-hidden rounded-md border">
                  <img src={photo} alt="" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => removePhoto(i)} className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => fileInputRef.current?.click()} className="flex h-16 w-16 items-center justify-center rounded-md border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary">
                <ImagePlus className="h-5 w-5" />
              </button>
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handlePhotoUpload} />
          </div>

          {/* Name & Date */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Name *</Label>
              <Input id="edit-name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-date">Date</Label>
              <Input id="edit-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>

          {/* Category & Reference */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-reference">Reference</Label>
              <Input id="edit-reference" value={reference} onChange={(e) => setReference(e.target.value)} />
            </div>
          </div>

          {/* Quantity & Price */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label htmlFor="edit-quantity">Quantity</Label>
              <Input id="edit-quantity" type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-price">Unit Price</Label>
              <Input id="edit-price" type="number" min="0" step="0.01" value={articlePrice} onChange={(e) => setArticlePrice(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Total</Label>
              <div className="flex h-9 items-center rounded-md bg-muted px-3 text-sm font-medium text-foreground">
                {formatCurrency(totalPrice)}
              </div>
            </div>
          </div>

          {/* Client Info */}
          <div className="rounded-md border bg-muted/30 p-3 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Client Info</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="edit-company">Company</Label>
                <Input id="edit-company" value={clientCompany} onChange={(e) => setClientCompany(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-clientCode">Client Code</Label>
                <Input id="edit-clientCode" value={clientCode} onChange={(e) => setClientCode(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-phone">Phone</Label>
              <Input id="edit-phone" type="tel" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} />
            </div>
          </div>

          {/* Location & Notes */}
          <div className="space-y-2">
            <Label htmlFor="edit-location">Location</Label>
            <Input id="edit-location" value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-notes">Notes</Label>
            <Textarea id="edit-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </div>

          <Button type="submit" className="w-full">Save Changes</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
