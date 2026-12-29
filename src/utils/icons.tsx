import {
  Banknote,
  Car,
  CreditCard,
  Dumbbell,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  PiggyBank,
  Plane,
  Receipt,
  ShoppingCart,
  Smartphone,
  Sparkles,
  TrendingUp,
  Utensils,
  Briefcase,
  Zap,
} from 'lucide-react';
import type { IconKey } from '../types/finance';

export function CategoryIcon({
  icon,
  className = 'w-[18px] h-[18px]',
}: {
  icon?: IconKey;
  className?: string;
}) {
  switch (icon) {
    case 'shopping_cart':
      return <ShoppingCart className={className} aria-hidden="true" />;
    case 'payments':
      return <Banknote className={className} aria-hidden="true" />;
    case 'home':
      return <Home className={className} aria-hidden="true" />;
    case 'directions_car':
      return <Car className={className} aria-hidden="true" />;
    case 'account_balance':
      return <Landmark className={className} aria-hidden="true" />;
    case 'local_activity':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'health_and_safety':
      return <HeartPulse className={className} aria-hidden="true" />;
    case 'restaurant':
      return <Utensils className={className} aria-hidden="true" />;
    case 'bolt':
      return <Zap className={className} aria-hidden="true" />;
    case 'school':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'flight':
      return <Plane className={className} aria-hidden="true" />;
    case 'work':
      return <Briefcase className={className} aria-hidden="true" />;
    case 'trending_up':
      return <TrendingUp className={className} aria-hidden="true" />;
    case 'credit_card':
      return <CreditCard className={className} aria-hidden="true" />;
    case 'savings':
      return <PiggyBank className={className} aria-hidden="true" />;
    case 'smartphone':
      return <Smartphone className={className} aria-hidden="true" />;
    case 'fitness':
      return <Dumbbell className={className} aria-hidden="true" />;
    case 'receipt':
    default:
      return <Receipt className={className} aria-hidden="true" />;
  }
}

export const ICON_OPTIONS: { key: IconKey; label: string }[] = [
  { key: 'home', label: 'Moradia' },
  { key: 'shopping_cart', label: 'Mercado' },
  { key: 'restaurant', label: 'Restaurante' },
  { key: 'directions_car', label: 'Transporte' },
  { key: 'local_activity', label: 'Lazer' },
  { key: 'health_and_safety', label: 'Saúde' },
  { key: 'school', label: 'Educação' },
  { key: 'flight', label: 'Viagem' },
  { key: 'bolt', label: 'Contas' },
  { key: 'smartphone', label: 'Tecnologia' },
  { key: 'fitness', label: 'Academia' },
  { key: 'payments', label: 'Pagamento' },
  { key: 'account_balance', label: 'Banco' },
  { key: 'work', label: 'Trabalho' },
  { key: 'trending_up', label: 'Investimentos' },
  { key: 'savings', label: 'Economia' },
  { key: 'credit_card', label: 'Cartão' },
  { key: 'receipt', label: 'Geral' },
];
