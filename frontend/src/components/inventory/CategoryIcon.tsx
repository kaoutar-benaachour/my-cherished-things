import { Armchair, Bike, BookOpen, CookingPot, FileText, Gem, Laptop, Package, Shirt, Wrench, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  Electronics: Laptop,
  Furniture: Armchair,
  Clothing: Shirt,
  Books: BookOpen,
  Kitchen: CookingPot,
  Tools: Wrench,
  Sports: Bike,
  Collectibles: Gem,
  Documents: FileText,
};

export function CategoryIcon({ category, className }: { category: string; className?: string }) {
  const Icon = ICONS[category] ?? Package;
  return <Icon className={className} aria-hidden="true" />;
}
