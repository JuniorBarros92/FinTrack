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
import { generateId } from '../utils/format';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

type Mutation = {
  table: string;
  action: 'update' | 'upsert' | 'delete';
  values?: Record<string, unknown>;
  filters?: Record<string, string>;
  onConflict?: string;
};

const OUTBOX_PREFIX = 'fintrack_outbox_v1:';
const running = new Map<string, Promise<boolean>>();

function readOutbox(userId: string): Mutation[] {
  const raw = localStorage.getItem(OUTBOX_PREFIX + userId);
  return raw ? JSON.parse(raw) as Mutation[] : [];
}

export function flushFinanceOutbox(userId: string): Promise<boolean> {
  const existing = running.get(userId);
  if (existing) return existing;
  const task = (async () => {
    if (!supabase) return false;
    try {
      while (true) {
        const queue = readOutbox(userId);
        if (!queue.length) return true;
        const item = queue[0];
        let query;
        if (item.action === 'upsert') {
          query = supabase.from(item.table).upsert(item.values!, item.onConflict ? { onConflict: item.onConflict } : undefined);
        } else if (item.action === 'update') {
          query = supabase.from(item.table).update(item.values!);
        } else {
          query = supabase.from(item.table).delete();
        }
        for (const [key, value] of Object.entries(item.filters ?? {})) query = query.eq(key, value);
        const { error } = await query;
        if (error) throw error;
        // Preserve mutations added while the request was in flight.
        const latest = readOutbox(userId);
        localStorage.setItem(OUTBOX_PREFIX + userId, JSON.stringify(latest.slice(1)));
      }
    } catch {
      window.dispatchEvent(new Event('fintrack-sync-error'));
      return false;
    }
  })();
  running.set(userId, task);
  void task.finally(() => running.delete(userId));
  return task;
}

async function queueMutation(userId: string, mutation: Mutation): Promise<void> {
  try {
    const queue = readOutbox(userId);
    localStorage.setItem(OUTBOX_PREFIX + userId, JSON.stringify([...queue, mutation]));
    await flushFinanceOutbox(userId);
    // A previous flush may have completed just as this mutation was added.
    if (readOutbox(userId).length && !running.has(userId)) await flushFinanceOutbox(userId);
  } catch {
    window.dispatchEvent(new Event('fintrack-sync-error'));
  }
}

function queueUpdate(table: string, userId: string, id: string, values: Record<string, unknown>) {
  if (!isUuid(id)) {
    window.dispatchEvent(new Event('fintrack-sync-error'));
    return Promise.resolve();
  }
  return queueMutation(userId, { table, action: 'update', values, filters: { id, user_id: userId } });
}

function mapCreditCard(row: any): CreditCard {
  return {
    id: row.id, name: row.name, issuer: row.issuer, brand: row.brand, last4: row.last4,
    limit: Number(row.credit_limit), usedAmount: Number(row.used_amount),
    closingDay: Number(row.closing_day), dueDay: Number(row.due_day),
    colorFrom: row.color_from, colorTo: row.color_to,
    externalAccountId: row.external_account_id ?? undefined,
    externalItemId: row.external_item_id ?? undefined,
    reportedLimit: row.reported_limit == null ? null : Number(row.reported_limit),
    reportedAvailable: row.reported_available == null ? null : Number(row.reported_available),
    reportedBalance: row.reported_balance == null ? null : Number(row.reported_balance),
    reportedInvoice: row.reported_invoice == null ? null : Number(row.reported_invoice),
    reportedBillDueDate: row.reported_bill_due_date ?? null,
    reportedDueDate: row.reported_due_date ?? null, syncedAt: row.synced_at ?? null,
  };
}

function mapTransaction(row: any): Transaction {
  return {
    id: row.id, description: row.description, amount: Number(row.amount), type: row.type,
    category: row.category, account: row.account_name, cardId: row.card_id ?? undefined,
    paymentMethod: row.payment_method ?? undefined, date: row.tx_date, status: row.status,
    notes: row.notes ?? undefined, icon: row.icon, externalId: row.external_id ?? undefined,
  };
}

export async function fetchBankFinanceState(userId: string): Promise<Pick<FinanceState, 'cards' | 'transactions'>> {
  if (!supabase) throw new Error('Supabase não configurado.');
  const [cards, transactions] = await Promise.all([
    supabase.from('credit_cards').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    fetchAllTransactions(userId),
  ]);
  if (cards.error) throw new Error(cards.error.message);
  if (transactions.error) throw new Error(transactions.error.message);
  return { cards: (cards.data ?? []).map(mapCreditCard), transactions: (transactions.data ?? []).map(mapTransaction) };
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
    fetchAllTransactions(userId),
    supabase.from('budgets').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    supabase.from('goals').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    supabase.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
  ]);

  for (const response of [profileRes, accountsRes, cardsRes, categoriesRes, txsRes, budgetsRes, goalsRes, notifsRes]) {
    if (response.error) throw new Error(response.error.message);
  }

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
    result.cards = cardsRes.data.map(mapCreditCard);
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
    result.transactions = txsRes.data.map(mapTransaction);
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

async function fetchAllTransactions(userId: string) {
  if (!supabase) return { data: [], error: null };
  const rows: any[] = [];
  for (let start = 0; ; start += 1000) {
    const response = await supabase.from('transactions').select('*').eq('user_id', userId)
      .order('tx_date', { ascending: false }).order('id', { ascending: true })
      .range(start, start + 999);
    if (response.error) return { data: null, error: response.error };
    rows.push(...(response.data ?? []));
    if ((response.data?.length ?? 0) < 1000) return { data: rows, error: null };
  }
}

export async function dbUpsertProfile(userId: string, profile: UserProfile, theme: 'dark' | 'light', prefs: NotificationPrefs) {
  return queueMutation(userId, { table: 'profiles', action: 'upsert', values: {
    id: userId, full_name: profile.name, first_name: profile.firstName, email: profile.email,
    plan: profile.plan, avatar_url: profile.avatarUrl, currency: profile.currency,
    hide_balances: profile.hideBalances, theme, notif_card_closing: prefs.cardClosing,
    notif_budget_alerts: prefs.budgetAlerts, notif_goal_milestones: prefs.goalMilestones,
    notif_monthly_report: prefs.monthlyReport,
  } });
}

export async function dbInsertTransaction(userId: string, tx: Omit<Transaction, 'id'>, id: string = generateId()): Promise<string> {
  await queueMutation(userId, { table: 'transactions', action: 'upsert', values: {
    id, user_id: userId, description: tx.description, amount: tx.amount, type: tx.type, category: tx.category,
    account_name: tx.account, card_id: tx.cardId && isUuid(tx.cardId) ? tx.cardId : null,
    tx_date: tx.date, status: tx.status, payment_method: tx.paymentMethod ?? null,
    notes: tx.notes ?? null, icon: tx.icon ?? 'receipt'
  } });
  return id;
}

export async function dbUpdateTransaction(userId: string, tx: Transaction) {
  return queueUpdate('transactions', userId, tx.id, {
    description: tx.description, amount: tx.amount, type: tx.type, category: tx.category,
    account_name: tx.account, card_id: tx.cardId && isUuid(tx.cardId) ? tx.cardId : null,
    tx_date: tx.date, status: tx.status, payment_method: tx.paymentMethod ?? null,
    notes: tx.notes ?? null, icon: tx.icon ?? 'receipt',
  });
}

export async function dbDeleteRow(table: string, userId: string, id: string) {
  if (!isUuid(id)) return;
  return queueMutation(userId, { table, action: 'delete', filters: { id, user_id: userId } });
}

export async function dbInsertAccount(userId: string, acc: Omit<Account, 'id'>, id: string = generateId()): Promise<string> {
  await queueMutation(userId, { table: 'accounts', action: 'upsert', values: {
    id, user_id: userId, name: acc.name, institution: acc.institution, type: acc.type,
    initial_balance: acc.initialBalance, color: acc.color, account_number: acc.accountNumber
  } });
  return id;
}

export async function dbUpdateAccount(userId: string, acc: Account) {
  return queueUpdate('accounts', userId, acc.id, {
    name: acc.name, institution: acc.institution, type: acc.type,
    initial_balance: acc.initialBalance, color: acc.color, account_number: acc.accountNumber,
  });
}

export async function dbInsertCard(userId: string, card: Omit<CreditCard, 'id'>, id: string = generateId()): Promise<string> {
  await queueMutation(userId, { table: 'credit_cards', action: 'upsert', values: {
    id, user_id: userId, name: card.name, issuer: card.issuer, brand: card.brand, last4: card.last4,
    credit_limit: card.limit, used_amount: card.usedAmount, closing_day: card.closingDay,
    due_day: card.dueDay, color_from: card.colorFrom, color_to: card.colorTo
  } });
  return id;
}

export async function dbUpdateCard(userId: string, card: CreditCard) {
  return queueUpdate('credit_cards', userId, card.id, {
    name: card.name, issuer: card.issuer, brand: card.brand, last4: card.last4,
    credit_limit: card.limit, used_amount: card.usedAmount, closing_day: card.closingDay,
    due_day: card.dueDay, color_from: card.colorFrom, color_to: card.colorTo,
  });
}

export async function dbInsertCategory(userId: string, cat: Omit<Category, 'id'>, id: string = generateId()): Promise<string> {
  await queueMutation(userId, { table: 'categories', action: 'upsert', values: {
    id, user_id: userId, name: cat.name, type: cat.type, color: cat.color, icon: cat.icon
  } });
  return id;
}

export async function dbUpdateCategory(userId: string, cat: Category) {
  return queueUpdate('categories', userId, cat.id, {
    name: cat.name, type: cat.type, color: cat.color, icon: cat.icon,
  });
}

export async function dbUpsertBudget(userId: string, category: string, limit: number) {
  return queueMutation(userId, { table: 'budgets', action: 'upsert',
    values: { user_id: userId, category, monthly_limit: limit }, onConflict: 'user_id,category' });
}

export async function dbInsertGoal(userId: string, goal: Omit<Goal, 'id'>, id: string = generateId()): Promise<string> {
  await queueMutation(userId, { table: 'goals', action: 'upsert', values: {
    id, user_id: userId, name: goal.name, target_amount: goal.targetAmount, current_amount: goal.currentAmount,
    deadline: goal.deadline, color_token: goal.colorToken, description: goal.description ?? null
  } });
  return id;
}

export async function dbUpdateGoal(userId: string, goal: Goal) {
  return queueUpdate('goals', userId, goal.id, {
    name: goal.name, target_amount: goal.targetAmount, current_amount: goal.currentAmount,
    deadline: goal.deadline, color_token: goal.colorToken, description: goal.description ?? null,
  });
}

export async function dbMarkNotificationRead(userId: string, id: string) {
  return queueUpdate('notifications', userId, id, { is_read: true });
}

export async function dbMarkAllNotificationsRead(userId: string) {
  return queueMutation(userId, { table: 'notifications', action: 'update', values: { is_read: true },
    filters: { user_id: userId } });
}

export async function dbDeleteBudget(userId: string, category: string) {
  return queueMutation(userId, { table: 'budgets', action: 'delete', filters: { user_id: userId, category } });
}
