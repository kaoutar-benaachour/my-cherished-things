import { useState, useRef } from "react";
import { InventoryItem, CATEGORIES, Photo } from "@/lib/inventory";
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
import { Pencil, ImagePlus, X, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { preparePhotos } from "@/lib/photos";

interface PhotoPreview {
  file: File;
  preview: string;
}

interface EditItemDialogProps {
  item: InventoryItem;
  onUpdate: (id: string, formData: FormData) => Promise<unknown>;
}

export function EditItemDialog({ item, onUpdate }: EditItemDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(item.name);
  const [category, setCategory] = useState(item.category);
  const [location, setLocation] = useState(item.location);
  const [notes, setNotes] = useState(item.notes);
  const [existingPhotos, setExistingPhotos] = useState<Photo[]>(item.photos);
  const [newPhotos, setNewPhotos] = useState<PhotoPreview[]>([]);
  const [date, setDate] = useState(item.date);
  const [clientCompany, setClientCompany] = useState(item.clientCompany);
  const [reference, setReference] = useState(item.reference);
  const [articlePrice, setArticlePrice] = useState(String(item.articlePrice || ""));
  const [clientCode, setClientCode] = useState(item.clientCode);
  const [clientPhone, setClientPhone] = useState(item.clientPhone);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const handleOpenChange = (isOpen: boolean) => {
    if (saving) return;
    if (isOpen) {
      setSaveError("");
      setName(item.name);
      setCategory(item.category);
      setLocation(item.location);
      setNotes(item.notes);
      setExistingPhotos([...item.photos]);
      newPhotos.forEach((p) => URL.revokeObjectURL(p.preview));
      setNewPhotos([]);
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
    const previews: PhotoPreview[] = Array.from(files)
      .filter((file) => file.type.startsWith("image/"))
      .map((file) => ({ file, preview: URL.createObjectURL(file) }));
    setNewPhotos((prev) => [...prev, ...previews]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeExistingPhoto = (index: number) => {
    setExistingPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const removeNewPhoto = (index: number) => {
    setNewPhotos((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || saving) return;

    const formData = new FormData();
    formData.append("name", name.trim());
    formData.append("category", category);
    formData.append("location", location.trim());
    formData.append("notes", notes.trim());
    formData.append("date", date);
    formData.append("clientCompany", clientCompany.trim());
    formData.append("reference", reference.trim());
    formData.append("articlePrice", articlePrice || "0");
    formData.append("clientCode", clientCode.trim());
    formData.append("clientPhone", clientPhone.trim());
    item.photos
      .filter((photo) => !existingPhotos.some((kept) => kept.id === photo.id))
      .forEach((photo) => formData.append("removePhotoIds", photo.id));

    setSaving(true);
    setSaveError("");
    try {
      const files = await preparePhotos(newPhotos.map((p) => p.file));
      files.forEach((file) => formData.append("photos", file));
      await onUpdate(item.id, formData);
      toast({ title: "Item updated", description: `${name.trim()} has been saved.` });
      setOpen(false);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save the item");
    } finally {
      setSaving(false);
    }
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
              {existingPhotos.map((photo, i) => (
                <div key={photo.id} className="relative h-16 w-16 overflow-hidden rounded-md border">
                  <img src={photo.url} alt="" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => removeExistingPhoto(i)} aria-label="Remove photo" className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              {newPhotos.map((photo, i) => (
                <div key={`new-${i}`} className="relative h-16 w-16 overflow-hidden rounded-md border">
                  <img src={photo.preview} alt="" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => removeNewPhoto(i)} aria-label="Remove photo" className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground">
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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

          {/* Price */}
          <div className="space-y-2">
            <Label htmlFor="edit-price">Price</Label>
            <Input id="edit-price" type="number" min="0" step="0.01" value={articlePrice} onChange={(e) => setArticlePrice(e.target.value)} />
          </div>

          {/* Client Info */}
          <div className="rounded-md border bg-muted/30 p-3 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Client Info</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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

          {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
          <Button type="submit" className="w-full gap-2" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {saving ? "Saving…" : "Save Changes"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
