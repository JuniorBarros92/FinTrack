import { PAYMENT_METHOD_LABELS, type PaymentMethod } from '../types/finance';

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const MONTH_SHORT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

export function formatCurrency(
  value: number,
  currency: 'BRL' | 'USD' | 'EUR' = 'BRL',
  hide = false,
  decimals = 2
): string {
  if (hide) {
    const symbol = currency === 'BRL' ? 'R$' : currency === 'USD' ? '$' : '€';
    return `${symbol} •••••`;
  }
  const locale = currency === 'BRL' ? 'pt-BR' : currency === 'USD' ? 'en-US' : 'de-DE';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatCompactCurrency(
  value: number,
  currency: 'BRL' | 'USD' | 'EUR' = 'BRL',
  hide = false
): string {
  return formatCurrency(value, currency, hide, 0);
}

export function formatSignedCurrency(
  value: number,
  type: 'receita' | 'despesa',
  currency: 'BRL' | 'USD' | 'EUR' = 'BRL',
  hide = false
): string {
  const prefix = type === 'receita' ? '+' : '-';
  if (hide) {
    const symbol = currency === 'BRL' ? 'R$' : currency === 'USD' ? '$' : '€';
    return `${prefix} ${symbol} •••••`;
  }
  const formatted = formatCurrency(Math.abs(value), currency, false, 2);
  return `${prefix} ${formatted}`;
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;
}

export function formatDateBR(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function getPeriodLabel(period: string): string {
  const [year, monthStr] = period.split('-');
  const monthIdx = parseInt(monthStr, 10) - 1;
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return period;
  return `${MONTH_NAMES[monthIdx]} ${year}`;
}

export function getPeriodShortLabel(period: string): string {
  const [, monthStr] = period.split('-');
  const monthIdx = parseInt(monthStr, 10) - 1;
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return period;
  return MONTH_SHORT[monthIdx];
}

export function getMonthNameLower(period: string): string {
  const [, monthStr] = period.split('-');
  const monthIdx = parseInt(monthStr, 10) - 1;
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return period;
  return MONTH_NAMES[monthIdx].toLowerCase();
}

export function getPreviousPeriod(period: string): string {
  const [yearStr, monthStr] = period.split('-');
  let year = parseInt(yearStr, 10);
  let month = parseInt(monthStr, 10) - 1;
  if (month === 0) {
    month = 12;
    year -= 1;
  }
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function generateId(_prefix = 'id'): string {
  // Stable client IDs allow edits to be queued before the first save finishes.
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const n = Math.floor(Math.random() * 16);
    return (c === 'x' ? n : (n & 3) | 8).toString(16);
  });
}

export function exportTransactionsToCSV(
  transactions: Array<{
    date: string;
    description: string;
    category: string;
    account: string;
    type: string;
    status: string;
    paymentMethod?: PaymentMethod;
    amount: number;
    notes?: string;
  }>,
  filename = 'fintrack-transacoes.csv'
): void {
  const headers = ['Data', 'Descrição', 'Categoria', 'Conta', 'Tipo', 'Pagamento', 'Status', 'Valor', 'Observações'];
  const escapeCell = (val: string | number | undefined) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };
  const rows = transactions.map((t) =>
    [
      formatDateBR(t.date),
      t.description,
      t.category,
      t.account,
      t.type === 'receita' ? 'Receita' : 'Despesa',
      t.paymentMethod ? PAYMENT_METHOD_LABELS[t.paymentMethod] : '',
      t.status === 'pago' ? 'Pago' : 'Pendente',
      t.amount.toFixed(2).replace('.', ','),
      t.notes ?? '',
    ]
      .map(escapeCell)
      .join(';')
  );
  const csv = '\uFEFF' + [headers.map(escapeCell).join(';'), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function localDateString(date = new Date()): string {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
