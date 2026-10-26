import {
  Car,
  Dumbbell,
  Footprints,
  Gem,
  LayoutGrid,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sofa,
  Sparkles,
  ToyBrick,
  Wrench,
  type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  Car,
  Dumbbell,
  Footprints,
  Gem,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sofa,
  Sparkles,
  ToyBrick,
  Wrench,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = icons[name] ?? LayoutGrid;
  return <Icon className={className} aria-hidden />;
}
