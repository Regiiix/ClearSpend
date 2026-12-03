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

const DARK_CONTRAST_COLORS: Record<string, string> = {
  '#264638': '#8EC5AB',
  '#315446': '#9DC1B1',
  '#3d6657': '#A3CBB9',
  '#247040': '#7CE0A1',
  '#3d7068': '#8CC4BB',
  '#476579': '#93B5CC',
  '#3a7563': '#8BCAB7',
  '#4a5568': '#A0AEC0',
  '#64748b': '#94A3B8',
  '#7e5265': '#C99DB0',
  '#4e8752': '#8FD193',
  '#8f7e4f': '#C7B684',
};

interface CategoryIconProps {
  name: string;
  className?: string;
  color?: string;
}

export function CategoryIcon({ name, className = 'w-5 h-5', color }: CategoryIconProps) {
  const IconComponent = ICON_MAP[name] || CircleEllipsis;
  const darkColor = color ? DARK_CONTRAST_COLORS[color.toLowerCase()] || color : undefined;
  const iconStyle = color
    ? ({ '--cs-icon': color, '--cs-icon-dark': darkColor } as React.CSSProperties)
    : undefined;

  return (
    <IconComponent
      className={color ? `cs-cat-icon ${className}` : className}
      style={iconStyle}
      aria-hidden="true"
    />
  );
}
