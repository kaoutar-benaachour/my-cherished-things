import { useState, useRef } from "react";
import { CATEGORIES } from "@/lib/inventory";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, ImagePlus, X, Sparkles, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { api, type ItemSuggestion } from "@/lib/api";
import { preparePhotos } from "@/lib/photos";
import { useToast } from "@/hooks/use-toast";

interface AddItemDialogProps {
  onAdd: (formData: FormData) => Promise<unknown>;
}

interface PhotoPreview {
  file: File;
  preview: string;
}

// What the AI last wrote into the form, and from which photo.
interface AppliedSuggestion {
  file: File;
  name: string;
  category: string;
  notes: string;
  price: string;
}

export function AddItemDialog({ onAdd }: AddItemDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [photos, setPhotos] = useState<PhotoPreview[]>([]);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [clientCompany, setClientCompany] = useState("");
  const [reference, setReference] = useState("");
  const [articlePrice, setArticlePrice] = useState("");
  const [clientCode, setClientCode] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { isDemo } = useAuth();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestError, setSuggestError] = useState("");
  const [applied, setApplied] = useState<AppliedSuggestion | null>(null);

  // A field still belongs to the AI if it is empty or the user has not
  // changed what the AI wrote. Fields the user edited are never touched.
  const isAiOwned = (value: string, aiValue: string | undefined) =>
    !value.trim() || (aiValue !== undefined && value === aiValue);

  const reset = () => {
    setName("");
    setCategory(CATEGORIES[0]);
    setLocation("");
    setNotes("");
    photos.forEach((p) => URL.revokeObjectURL(p.preview));
    setPhotos([]);
    setDate(new Date().toISOString().split("T")[0]);
    setClientCompany("");
    setReference("");
    setArticlePrice("");
    setClientCode("");
    setClientPhone("");
    setSuggestError("");
    setSaveError("");
    setApplied(null);
  };

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const newPhotos: PhotoPreview[] = Array.from(files)
      .filter((file) => file.type.startsWith("image/"))
      .map((file) => ({ file, preview: URL.createObjectURL(file) }));
    setPhotos((prev) => [...prev, ...newPhotos]);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    addFiles(e.target.files);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (!saving) addFiles(e.dataTransfer.files);
  };

  const removePhoto = (index: number) => {
    const removed = photos[index];
    URL.revokeObjectURL(removed.preview);
    setPhotos((prev) => prev.filter((_, i) => i !== index));

    // Removing the photo a suggestion came from takes back what the AI wrote,
    // except fields the user has edited since.
    if (applied && applied.file === removed.file) {
      if (name === applied.name) setName("");
      if (notes === applied.notes) setNotes("");
      if (articlePrice === applied.price) setArticlePrice("");
      if (category === applied.category) setCategory(CATEGORIES[0]);
      setApplied(null);
    }
  };

  const applySuggestion = (file: File, suggestion: ItemSuggestion) => {
    const next: AppliedSuggestion = {
      file,
      name: suggestion.name,
      category: suggestion.category,
      notes: suggestion.description,
      price: suggestion.estimatedValue > 0 ? String(suggestion.estimatedValue) : "",
    };
    if (isAiOwned(name, applied?.name)) setName(next.name);
    if (isAiOwned(notes, applied?.notes)) setNotes(next.notes);
    if (isAiOwned(articlePrice, applied?.price)) setArticlePrice(next.price);
    setCategory(next.category);
    setApplied(next);
  };

  // Uses the first photo.
  const handleSuggest = async () => {
    if (photos.length === 0) return;
    const file = photos[0].file;
    setSuggesting(true);
    setSuggestError("");
    try {
      const [small] = await preparePhotos([file]);
      applySuggestion(file, await api.suggestFromPhoto(small, isDemo));
    } catch (error) {
      setSuggestError(error instanceof Error ? error.message : "Could not get a suggestion");
    } finally {
      setSuggesting(false);
    }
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

    setSaving(true);
    setSaveError("");
    try {
      const files = await preparePhotos(photos.map((p) => p.file));
      files.forEach((file) => formData.append("photos", file));
      await onAdd(formData);
      toast({ title: "Item added", description: `${name.trim()} is in your inventory.` });
      reset();
      setOpen(false);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save the item");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !saving && setOpen(next)}>
      <DialogTrigger asChild>
        <Button className="gap-2" aria-label="Add Item">
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Add Item</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">Add New Item</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Photos */}
          <div
            className="space-y-2"
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <Label>Photos</Label>
            {photos.length === 0 ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`flex w-full flex-col items-center gap-1 rounded-lg border-2 border-dashed px-4 py-7 text-center transition-colors hover:border-primary ${dragging ? "border-primary bg-accent" : "border-border"}`}
              >
                <Sparkles className="mb-1 h-6 w-6 text-primary" aria-hidden="true" />
                <span className="text-sm font-semibold text-foreground">Add a photo and let AI fill in the details</span>
                <span className="text-xs text-muted-foreground">Drop it here, or click to choose one</span>
              </button>
            ) : (
            <div className="flex flex-wrap gap-2">
              {photos.map((photo, i) => (
                <div key={i} className="relative h-16 w-16 overflow-hidden rounded-md border">
                  <img src={photo.preview} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removePhoto(i)}
                    aria-label="Remove photo"
                    className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Add another photo"
                className="flex h-16 w-16 items-center justify-center rounded-md border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <ImagePlus className="h-5 w-5" />
              </button>
            </div>
            )}
            {photos.length > 0 && (
                <Button
                  type="button"
                  className="w-full gap-2"
                  onClick={handleSuggest}
                  disabled={suggesting}
                >
                  {suggesting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {suggesting ? "Looking at your photo…" : "Suggest details with AI"}
                </Button>
            )}
            {suggestError && <p className="text-sm text-destructive">{suggestError}</p>}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handlePhotoUpload}
            />
          </div>

          {/* Name & Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. MacBook Pro"
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          {/* Category & Reference */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reference">Reference</Label>
              <Input
                id="reference"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="e.g. REF-001"
              />
            </div>
          </div>

          {/* Price */}
          <div className="space-y-2">
            <Label htmlFor="articlePrice">Price</Label>
            <Input
              id="articlePrice"
              type="number"
              min="0"
              step="0.01"
              value={articlePrice}
              onChange={(e) => setArticlePrice(e.target.value)}
              placeholder="0.00"
            />
          </div>

          {/* Client Info */}
          <div className="rounded-md border bg-muted/30 p-3 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Client Info</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="clientCompany">Company</Label>
                <Input
                  id="clientCompany"
                  value={clientCompany}
                  onChange={(e) => setClientCompany(e.target.value)}
                  placeholder="Company name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="clientCode">Client Code</Label>
                <Input
                  id="clientCode"
                  value={clientCode}
                  onChange={(e) => setClientCode(e.target.value)}
                  placeholder="e.g. CLT-001"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="clientPhone">Phone</Label>
              <Input
                id="clientPhone"
                type="tel"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="+1 234 567 890"
              />
            </div>
          </div>

          {/* Location & Notes */}
          <div className="space-y-2">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Office, Garage"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes..."
              rows={2}
            />
          </div>

          {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
          <Button type="submit" className="w-full gap-2" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {saving ? "Saving…" : "Add to Inventory"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
