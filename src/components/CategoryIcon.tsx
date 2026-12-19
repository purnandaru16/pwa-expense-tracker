import {
  BookOpen,
  Car,
  Coffee,
  Gamepad2,
  Gift,
  HeartPulse,
  Home,
  Package,
  Receipt,
  ShoppingBag,
  Sparkles,
  Tag,
  Utensils,
  Zap,
  type LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  utensils: Utensils,
  coffee: Coffee,
  car: Car,
  "shopping-bag": ShoppingBag,
  receipt: Receipt,
  package: Package,
  "heart-pulse": HeartPulse,
  zap: Zap,
  home: Home,
  sparkles: Sparkles,
  tag: Tag,
  gift: Gift,
  "gamepad-2": Gamepad2,
  "book-open": BookOpen,
};

export function CategoryIcon({
  icon,
  className = "w-4 h-4",
}: {
  icon: string;
  className?: string;
}) {
  const IconComp = ICON_MAP[icon] ?? Package;
  return <IconComp className={className} />;
}
