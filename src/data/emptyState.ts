import type { FinanceState } from '../types/finance';

export function createEmptyState(name = '', email = ''): FinanceState {
  const cleanName = name.trim();
  return {
    theme: 'dark',
    profile: {
      name: cleanName,
      firstName: cleanName.split(/\s+/)[0] || 'Usuário',
      email: email.trim().toLowerCase(),
      plan: 'Plano Pessoal',
      avatarUrl: '',
      currency: 'BRL',
      hideBalances: false,
    },
    notificationPrefs: {
      cardClosing: true,
      budgetAlerts: true,
      goalMilestones: true,
      monthlyReport: false,
    },
    accounts: [],
    cards: [],
    categories: [],
    transactions: [],
    budgets: [],
    goals: [],
    notifications: [],
  };
}
