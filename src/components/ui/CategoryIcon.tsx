import React from 'react';
import {
  ShoppingBasket,
  Home,
  Zap,
  Car,
  Utensils,
  Film,
  HeartPulse,
  ShoppingBag,
  GraduationCap,
  CircleEllipsis,
  Briefcase,
  Laptop,
  TrendingUp,
  Gift,
  RefreshCw,
  Coins,
  PiggyBank,
  CreditCard,
  Wallet,
  Plane,
  PawPrint,
  Smartphone,
  Wifi,
  Dumbbell,
  Baby,
  Wrench,
  BookOpen,
  Shield,
  ArrowLeftRight,
  LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  ShoppingBasket,
  Home,
  Zap,
  Car,
  Utensils,
  Film,
  HeartPulse,
  ShoppingBag,
  GraduationCap,
  CircleEllipsis,
  Briefcase,
  Laptop,
  TrendingUp,
  Gift,
  RefreshCw,
  Coins,
  PiggyBank,
  CreditCard,
  Wallet,
  Plane,
  PawPrint,
  Smartphone,
  Wifi,
  Dumbbell,
  Baby,
  Wrench,
  BookOpen,
  Shield,
  ArrowLeftRight,
};

export const AVAILABLE_CATEGORY_ICONS = [
  'ShoppingBasket',
  'Home',
  'Zap',
  'Car',
  'Utensils',
  'Film',
  'HeartPulse',
  'ShoppingBag',
  'GraduationCap',
  'Briefcase',
  'Laptop',
  'TrendingUp',
  'PiggyBank',
  'Wallet',
  'Plane',
  'PawPrint',
  'Smartphone',
  'Wifi',
  'Dumbbell',
  'Baby',
  'Wrench',
  'BookOpen',
  'Shield',
  'Gift',
  'Coins',
];

interface CategoryIconProps {
  name: string;
  className?: string;
  color?: string;
}

export function CategoryIcon({ name, className = 'w-5 h-5', color }: CategoryIconProps) {
  const IconComponent = ICON_MAP[name] || CircleEllipsis;
  return <IconComponent className={className} style={{ color }} aria-hidden="true" />;
}
