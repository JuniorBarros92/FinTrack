import { Banknote, CalendarDays, CreditCard, Plus, Smartphone, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { getCategoryOptions } from '../data/categoryDefaults';
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from '../types/finance';
import { formatCurrency, localDateString } from '../utils/format';

const paymentIcons = {
  credito: CreditCard,
  debito: CreditCard,
  dinheiro: Banknote,
  pix: Smartphone,
};

export function DailyExpensesCard() {
  const { state, addTransaction, openEditTxModal } = useFinance();
  const [isOpen, setIsOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [method, setMethod] = useState<PaymentMethod | ''>('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(localDateString);
  const [error, setError] = useState('');
  const today = localDateString();
  const currency = state.profile.currency;
  const hide = state.profile.hideBalances;

  const todayExpenses = useMemo(() => state.transactions.filter((tx) =>
    tx.date === today && tx.type === 'despesa' && tx.status === 'pago' && tx.category !== 'Transferência'
  ), [state.transactions, today]);
  const total = todayExpenses.reduce((sum, tx) => sum + tx.amount, 0);

  const closeForm = () => {
    setIsOpen(false);
    setAmount('');
    setDescription('');
    setMethod('');
    setCategory('');
    setDate(localDateString());
    setError('');
  };

  const saveExpense = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = amount.trim().replace(/\./g, '').replace(',', '.');
    const value = Number(amount.includes(',') ? normalized : amount.trim());
    if (!Number.isFinite(value) || value <= 0 || !method || !date) {
      setError('Informe um valor válido, a forma de pagamento e a data.');
      return;
    }
    addTransaction({
      description: description.trim() || 'Gasto diário',
      amount: value,
      type: 'despesa',
      category: category || 'Sem categoria',
      account: state.accounts[0]?.name ?? '',
      paymentMethod: method,
      date,
      status: 'pago',
    });
    closeForm();
  };

  return (
    <section aria-labelledby="daily-expenses-title" className="bg-surface-card border border-outline-strong rounded-2xl p-5 lg:p-6 flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-xl bg-primary-container text-on-primary-container inline-flex items-center justify-center shrink-0">
            <CalendarDays className="w-6 h-6" aria-hidden="true" />
          </span>
          <div>
            <h3 id="daily-expenses-title" className="font-title text-[18px] font-semibold text-on-surface">Gastos de hoje</h3>
            <p className="text-[13px] text-on-surface-muted">{todayExpenses.length} {todayExpenses.length === 1 ? 'gasto pago' : 'gastos pagos'} hoje</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <p className="font-headline text-[24px] font-semibold text-on-surface tabular-nums">{formatCurrency(total, currency, hide)}</p>
          <button
            type="button"
            onClick={() => isOpen ? closeForm() : setIsOpen(true)}
            aria-expanded={isOpen}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary font-medium text-[14px] hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            {isOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Plus className="w-5 h-5" aria-hidden="true" />}
            {isOpen ? 'Fechar' : 'Adicionar gasto'}
          </button>
        </div>
      </div>

      {isOpen && (
        <form onSubmit={saveExpense} className="border-t border-outline pt-4 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5 text-[13px] text-on-surface-muted">
              Valor
              <input
                autoFocus required inputMode="decimal" name="dailyAmount"
                value={amount} onChange={(e) => setAmount(e.target.value)}
                placeholder="Ex.: 25,90"
                className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[16px] text-on-surface focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-on-surface-muted">
              O que você comprou? (opcional)
              <input
                name="dailyDescription" value={description} onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex.: Gasolina"
                className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none"
              />
            </label>
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="text-[13px] text-on-surface-muted mb-2">Como pagou?</legend>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((option) => {
                const Icon = paymentIcons[option];
                return (
                  <button
                    type="button" key={option} aria-pressed={method === option}
                    onClick={() => setMethod(option)}
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-[13px] font-medium cursor-pointer ${method === option ? 'border-primary bg-primary-container text-on-primary-container' : 'border-outline-strong bg-surface text-on-surface hover:border-primary'}`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />{PAYMENT_METHOD_LABELS[option]}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="flex flex-col gap-1.5 text-[13px] text-on-surface-muted">
              Data
              <input type="date" required value={date} onChange={(e) => setDate(e.target.value)}
                onClick={(e) => { try { e.currentTarget.showPicker?.(); } catch { /* Native date input remains available */ } }}
                className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none" />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-on-surface-muted">
              Categoria (opcional)
              <select value={category} onChange={(e) => setCategory(e.target.value)}
                className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface">
                <option value="">Sem categoria</option>
                {getCategoryOptions('despesa', state.categories).map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </select>
            </label>
          </div>
          {error && <p role="alert" className="text-error text-[13px]">{error}</p>}
          <div className="flex justify-end">
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-primary text-on-primary font-medium hover:bg-primary-hover cursor-pointer">
              Salvar gasto
            </button>
          </div>
        </form>
      )}

      {todayExpenses.length > 0 && (
        <ul className="border-t border-outline divide-y divide-outline">
          {todayExpenses.slice(0, 5).map((tx) => (
            <li key={tx.id}>
              <button type="button" onClick={() => openEditTxModal(tx)}
                className="w-full flex items-center justify-between gap-3 py-2.5 text-left hover:bg-surface-elevated rounded-lg cursor-pointer">
                <span className="min-w-0">
                  <span className="block text-[14px] font-medium text-on-surface truncate">{tx.description}</span>
                  <span className="block text-[12px] text-on-surface-muted">{tx.paymentMethod ? PAYMENT_METHOD_LABELS[tx.paymentMethod] : 'Pagamento não informado'}</span>
                </span>
                <span className="text-[14px] font-medium text-on-surface tabular-nums">{formatCurrency(tx.amount, currency, hide)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
