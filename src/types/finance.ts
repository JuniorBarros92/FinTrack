export type NavRoute =
  | 'dashboard'
  | 'ganhos'
  | 'transacoes'
  | 'contas'
  | 'cartoes'
  | 'categorias'
  | 'orcamentos'
  | 'metas'
  | 'relatorios'
  | 'configuracoes';

export type TransactionType = 'receita' | 'despesa';

export type TransactionStatus = 'pago' | 'pendente';

export const PAYMENT_METHOD_LABELS = {
  credito: 'Cartão de crédito',
  debito: 'Cartão de débito',
  dinheiro: 'Dinheiro',
  pix: 'Pix',
} as const;

export type PaymentMethod = keyof typeof PAYMENT_METHOD_LABELS;

export type IconKey =
  | 'shopping_cart'
  | 'payments'
  | 'home'
  | 'directions_car'
  | 'account_balance'
  | 'local_activity'
  | 'health_and_safety'
  | 'restaurant'
  | 'bolt'
  | 'school'
  | 'flight'
  | 'work'
  | 'trending_up'
  | 'receipt'
  | 'credit_card'
  | 'savings'
  | 'smartphone'
  | 'fitness';

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
  account: string;
  date: string; // YYYY-MM-DD
  status: TransactionStatus;
  notes?: string;
  icon?: IconKey;
  cardId?: string;
  paymentMethod?: PaymentMethod;
  externalId?: string;
}

export interface Account {
  id: string;
  name: string;
  institution: string;
  type: 'corrente' | 'poupanca' | 'investimento' | 'carteira';
  initialBalance: number;
  color: string;
  accountNumber: string;
}

export interface CreditCard {
  id: string;
  name: string;
  issuer: string;
  brand: 'Mastercard' | 'Visa' | 'Elo' | 'Outro';
  last4: string;
  limit: number;
  usedAmount: number;
  closingDay: number;
  dueDay: number;
  colorFrom: string;
  colorTo: string;
  externalAccountId?: string;
  externalItemId?: string;
  reportedLimit?: number | null;
  reportedAvailable?: number | null;
  reportedBalance?: number | null;
  reportedInvoice?: number | null;
  reportedBillDueDate?: string | null;
  reportedDueDate?: string | null;
  syncedAt?: string | null;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
  icon: IconKey;
}

export interface Budget {
  id: string;
  category: string;
  limit: number;
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string; // YYYY-MM-DD
  colorToken: 'primary' | 'info' | 'warning';
  description?: string;
}

export interface NotificationItem {
  id: string;
  message: string;
  timestamp: string;
  tone: 'primary' | 'warning' | 'info' | 'error';
  read: boolean;
}

export interface UserProfile {
  name: string;
  firstName: string;
  plan: string;
  email: string;
  avatarUrl: string;
  currency: 'BRL' | 'USD' | 'EUR';
  hideBalances: boolean;
}

export interface NotificationPrefs {
  cardClosing: boolean;
  budgetAlerts: boolean;
  goalMilestones: boolean;
  monthlyReport: boolean;
}

export interface FinanceState {
  transactions: Transaction[];
  accounts: Account[];
  cards: CreditCard[];
  categories: Category[];
  budgets: Budget[];
  goals: Goal[];
  notifications: NotificationItem[];
  profile: UserProfile;
  theme: 'dark' | 'light';
  notificationPrefs: NotificationPrefs;
}

export interface PeriodSummary {
  period: string; // YYYY-MM
  label: string;
  shortLabel: string;
  totalBalance: number;
  income: number;
  expenses: number;
  savings: number;
  savingsRate: number;
  balanceTrendText: string;
  balanceTrendPositive: boolean;
  incomeTrendText: string;
  incomeTrendPositive: boolean;
  expenseTrendText: string;
  expenseTrendPositive: boolean;
}
