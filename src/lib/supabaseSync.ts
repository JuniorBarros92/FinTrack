import type {
  Account,
  Budget,
  Category,
  CreditCard,
  FinanceState,
  Goal,
  NotificationItem,
  NotificationPrefs,
  Transaction,
  UserProfile,
} from '../types/finance';
import { supabase } from './supabase';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export async function fetchUserFinanceState(
  userId: string,
  fallbackProfile: UserProfile
): Promise<Partial<FinanceState>> {
  if (!supabase) return {};

  const [
    profileRes,
    accountsRes,
    cardsRes,
    categoriesRes,
    txsRes,
    budgetsRes,
    goalsRes,
    notifsRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('accounts').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    supabase.from('credit_cards').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    supabase.from('categories').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    supabase.from('transactions').select('*').eq('user_id', userId).order('tx_date', { ascending: false }),
    supabase.from('budgets').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    supabase.from('goals').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    supabase.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
  ]);

  const result: Partial<FinanceState> = {};

  if (profileRes.data) {
    const p = profileRes.data;
    result.profile = {
      name: p.full_name || fallbackProfile.name,
      firstName: p.first_name || fallbackProfile.firstName,
      email: p.email ?? fallbackProfile.email,
      plan: p.plan || 'Plano Pessoal',
      avatarUrl: p.avatar_url ?? '',
      currency: (p.currency as UserProfile['currency']) || 'BRL',
      hideBalances: Boolean(p.hide_balances),
    };
    result.theme = p.theme === 'light' ? 'light' : 'dark';
    result.notificationPrefs = {
      cardClosing: Boolean(p.notif_card_closing),
      budgetAlerts: Boolean(p.notif_budget_alerts),
      goalMilestones: Boolean(p.notif_goal_milestones),
      monthlyReport: Boolean(p.notif_monthly_report),
    };
  }

  if (accountsRes.data) {
    result.accounts = accountsRes.data.map((row): Account => ({
      id: row.id,
      name: row.name,
      institution: row.institution,
      type: row.type,
      initialBalance: Number(row.initial_balance),
      color: row.color,
      accountNumber: row.account_number,
    }));
  }

  if (cardsRes.data) {
    result.cards = cardsRes.data.map((row): CreditCard => ({
      id: row.id,
      name: row.name,
      issuer: row.issuer,
      brand: row.brand,
      last4: row.last4,
      limit: Number(row.credit_limit),
      usedAmount: Number(row.used_amount),
      closingDay: Number(row.closing_day),
      dueDay: Number(row.due_day),
      colorFrom: row.color_from,
      colorTo: row.color_to,
    }));
  }

  if (categoriesRes.data) {
    result.categories = categoriesRes.data.map((row): Category => ({
      id: row.id,
      name: row.name,
      type: row.type,
      color: row.color,
      icon: row.icon,
    }));
  }

  if (txsRes.data) {
    result.transactions = txsRes.data.map((row): Transaction => ({
      id: row.id,
      description: row.description,
      amount: Number(row.amount),
      type: row.type,
      category: row.category,
      account: row.account_name,
      cardId: row.card_id ?? undefined,
      date: row.tx_date,
      status: row.status,
      notes: row.notes ?? undefined,
      icon: row.icon,
    }));
  }

  if (budgetsRes.data) {
    result.budgets = budgetsRes.data.map((row): Budget => ({
      id: row.id,
      category: row.category,
      limit: Number(row.monthly_limit),
    }));
  }

  if (goalsRes.data) {
    result.goals = goalsRes.data.map((row): Goal => ({
      id: row.id,
      name: row.name,
      targetAmount: Number(row.target_amount),
      currentAmount: Number(row.current_amount),
      deadline: row.deadline,
      colorToken: row.color_token,
      description: row.description ?? undefined,
    }));
  }

  if (notifsRes.data) {
    result.notifications = notifsRes.data.map((row): NotificationItem => ({
      id: row.id,
      message: row.message,
      timestamp: row.timestamp_label,
      tone: row.tone,
      read: Boolean(row.is_read),
    }));
  }

  return result;
}

export async function dbUpsertProfile(
  userId: string,
  profile: UserProfile,
  theme: 'dark' | 'light',
  prefs: NotificationPrefs
) {
  if (!supabase) return;
  await supabase.from('profiles').upsert({
    id: userId,
    full_name: profile.name,
    first_name: profile.firstName,
    email: profile.email,
    plan: profile.plan,
    avatar_url: profile.avatarUrl,
    currency: profile.currency,
    hide_balances: profile.hideBalances,
    theme,
    notif_card_closing: prefs.cardClosing,
    notif_budget_alerts: prefs.budgetAlerts,
    notif_goal_milestones: prefs.goalMilestones,
    notif_monthly_report: prefs.monthlyReport,
  });
}

export async function dbInsertTransaction(userId: string, tx: Omit<Transaction, 'id'>): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('transactions')
    .insert({
      user_id: userId,
      description: tx.description,
      amount: tx.amount,
      type: tx.type,
      category: tx.category,
      account_name: tx.account,
      card_id: tx.cardId && isUuid(tx.cardId) ? tx.cardId : null,
      tx_date: tx.date,
      status: tx.status,
      notes: tx.notes ?? null,
      icon: tx.icon ?? 'receipt',
    })
    .select('id')
    .single();
  if (error) {
    console.error('Supabase insert transaction error:', error.message);
    return null;
  }
  return data?.id ?? null;
}

export async function dbUpdateTransaction(userId: string, tx: Transaction) {
  if (!supabase || !isUuid(tx.id)) return;
  await supabase
    .from('transactions')
    .update({
      description: tx.description,
      amount: tx.amount,
      type: tx.type,
      category: tx.category,
      account_name: tx.account,
      tx_date: tx.date,
      status: tx.status,
      notes: tx.notes ?? null,
      icon: tx.icon ?? 'receipt',
    })
    .eq('id', tx.id)
    .eq('user_id', userId);
}

export async function dbDeleteRow(table: string, userId: string, id: string) {
  if (!supabase || !isUuid(id)) return;
  await supabase.from(table).delete().eq('id', id).eq('user_id', userId);
}

export async function dbInsertAccount(userId: string, acc: Omit<Account, 'id'>): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('accounts')
    .insert({
      user_id: userId,
      name: acc.name,
      institution: acc.institution,
      type: acc.type,
      initial_balance: acc.initialBalance,
      color: acc.color,
      account_number: acc.accountNumber,
    })
    .select('id')
    .single();
  if (error) return null;
  return data?.id ?? null;
}

export async function dbUpdateAccount(userId: string, acc: Account) {
  if (!supabase || !isUuid(acc.id)) return;
  await supabase
    .from('accounts')
    .update({
      name: acc.name,
      institution: acc.institution,
      type: acc.type,
      initial_balance: acc.initialBalance,
      color: acc.color,
      account_number: acc.accountNumber,
    })
    .eq('id', acc.id)
    .eq('user_id', userId);
}

export async function dbInsertCard(userId: string, card: Omit<CreditCard, 'id'>): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('credit_cards')
    .insert({
      user_id: userId,
      name: card.name,
      issuer: card.issuer,
      brand: card.brand,
      last4: card.last4,
      credit_limit: card.limit,
      used_amount: card.usedAmount,
      closing_day: card.closingDay,
      due_day: card.dueDay,
      color_from: card.colorFrom,
      color_to: card.colorTo,
    })
    .select('id')
    .single();
  if (error) return null;
  return data?.id ?? null;
}

export async function dbUpdateCard(userId: string, card: CreditCard) {
  if (!supabase || !isUuid(card.id)) return;
  await supabase
    .from('credit_cards')
    .update({
      name: card.name,
      issuer: card.issuer,
      brand: card.brand,
      last4: card.last4,
      credit_limit: card.limit,
      used_amount: card.usedAmount,
      closing_day: card.closingDay,
      due_day: card.dueDay,
      color_from: card.colorFrom,
      color_to: card.colorTo,
    })
    .eq('id', card.id)
    .eq('user_id', userId);
}

export async function dbInsertCategory(userId: string, cat: Omit<Category, 'id'>): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('categories')
    .insert({
      user_id: userId,
      name: cat.name,
      type: cat.type,
      color: cat.color,
      icon: cat.icon,
    })
    .select('id')
    .single();
  if (error) return null;
  return data?.id ?? null;
}

export async function dbUpdateCategory(userId: string, cat: Category) {
  if (!supabase || !isUuid(cat.id)) return;
  await supabase
    .from('categories')
    .update({
      name: cat.name,
      type: cat.type,
      color: cat.color,
      icon: cat.icon,
    })
    .eq('id', cat.id)
    .eq('user_id', userId);
}

export async function dbUpsertBudget(userId: string, category: string, limit: number) {
  if (!supabase) return;
  await supabase
    .from('budgets')
    .upsert(
      { user_id: userId, category, monthly_limit: limit },
      { onConflict: 'user_id,category' }
    );
}

export async function dbInsertGoal(userId: string, goal: Omit<Goal, 'id'>): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('goals')
    .insert({
      user_id: userId,
      name: goal.name,
      target_amount: goal.targetAmount,
      current_amount: goal.currentAmount,
      deadline: goal.deadline,
      color_token: goal.colorToken,
      description: goal.description ?? null,
    })
    .select('id')
    .single();
  if (error) return null;
  return data?.id ?? null;
}

export async function dbUpdateGoal(userId: string, goal: Goal) {
  if (!supabase || !isUuid(goal.id)) return;
  await supabase
    .from('goals')
    .update({
      name: goal.name,
      target_amount: goal.targetAmount,
      current_amount: goal.currentAmount,
      deadline: goal.deadline,
      color_token: goal.colorToken,
      description: goal.description ?? null,
    })
    .eq('id', goal.id)
    .eq('user_id', userId);
}

export async function dbMarkNotificationRead(userId: string, id: string) {
  if (!supabase || !isUuid(id)) return;
  await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id)
    .eq('user_id', userId);
}

export async function dbMarkAllNotificationsRead(userId: string) {
  if (!supabase) return;
  await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);
}
