import {
  Banknote,
  Briefcase,
  Car,
  CreditCard,
  DollarSign,
  Gift,
  GraduationCap,
  Handshake,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  MapPin,
  MoreHorizontal,
  Palmtree,
  PartyPopper,
  Plane,
  PiggyBank,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  TrendingUp,
  Utensils,
  Wallet,
  Wifi,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export const ICON_MAP: Record<string, LucideIcon> = {
  ShoppingCart,
  Car,
  Zap,
  Wifi,
  Home,
  Utensils,
  HeartPulse,
  ShoppingBag,
  Gift,
  GraduationCap,
  Handshake,
  MapPin,
  MoreHorizontal,
  Palmtree,
  PartyPopper,
  Plane,
  Briefcase,
  Store,
  Laptop,
  Sparkles,
  TrendingUp,
  Banknote,
  DollarSign,
  CreditCard,
  Landmark,
  PiggyBank,
  Wallet,
};

export const CATEGORY_ICON_CHOICES = [
  'ShoppingCart',
  'Car',
  'Zap',
  'Wifi',
  'Home',
  'Utensils',
  'HeartPulse',
  'ShoppingBag',
  'Gift',
  'GraduationCap',
  'Handshake',
  'Briefcase',
  'Store',
  'Laptop',
  'TrendingUp',
  'Sparkles',
  'MoreHorizontal',
];

export const WALLET_ICON_CHOICES = [
  'Banknote',
  'DollarSign',
  'CreditCard',
  'Landmark',
  'PiggyBank',
  'Wallet',
];

export const TRIP_ICON_CHOICES = [
  'Plane',
  'MapPin',
  'Palmtree',
  'PartyPopper',
  'Car',
  'Home',
  'Gift',
  'Sparkles',
];

export const COLOR_SWATCHES = [
  '#0F9D7A',
  '#10B981',
  '#3B82F6',
  '#6366F1',
  '#8B5CF6',
  '#EC4899',
  '#EF4444',
  '#F59E0B',
  '#14B8A6',
  '#0EA5E9',
  '#D97706',
  '#64748B',
];

export function DynamicIcon({
  name,
  className = 'w-5 h-5',
  style,
}: {
  name: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const Icon = ICON_MAP[name] ?? Wallet;
  return <Icon className={className} style={style} aria-hidden="true" />;
}
