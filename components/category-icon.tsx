import {
  Bike,
  Car,
  CreditCard,
  Film,
  Fuel,
  GraduationCap,
  HeartPulse,
  Hotel,
  Laptop,
  LayoutGrid,
  Plane,
  Shirt,
  ShoppingBasket,
  ShoppingCart,
  Smartphone,
  Sofa,
  Sparkles,
  Utensils,
  WashingMachine,
  type LucideIcon,
} from 'lucide-react'

const ICONS: Record<string, LucideIcon> = {
  shirt: Shirt,
  laptop: Laptop,
  smartphone: Smartphone,
  'shopping-basket': ShoppingBasket,
  utensils: Utensils,
  bike: Bike,
  hotel: Hotel,
  plane: Plane,
  fuel: Fuel,
  film: Film,
  'graduation-cap': GraduationCap,
  'heart-pulse': HeartPulse,
  'shopping-cart': ShoppingCart,
  'washing-machine': WashingMachine,
  sofa: Sofa,
  car: Car,
  sparkles: Sparkles,
  'credit-card': CreditCard,
}

export function CategoryIcon({ name, className }: { name?: string | null; className?: string }) {
  const Icon = (name && ICONS[name]) || LayoutGrid
  return <Icon className={className} aria-hidden="true" />
}
