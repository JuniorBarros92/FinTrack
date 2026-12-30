import { ArrowDownRight, ArrowUpRight, CalendarDays, Plus, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { getCategoryOptions } from '../data/categoryDefaults';
import { formatCurrency, formatDateBR, getPeriodLabel, localDateString } from '../utils/format';

export function GainsView() {
  const { state, selectedPeriod, setSelectedPeriod, availablePeriods, addTransaction } = useFinance();
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Salário');
  const [date, setDate] = useState(localDateString());
  const [error, setError] = useState('');

  const periodTransactions = useMemo(
    () => state.transactions.filter((tx) => tx.date.slice(0, 7) === selectedPeriod && tx.category !== 'Transferência'),
    [state.transactions, selectedPeriod]
  );
  const income = periodTransactions.filter((tx) => tx.type === 'receita').reduce((sum, tx) => sum + tx.amount, 0);
  const expenses = periodTransactions.filter((tx) => tx.type === 'despesa').reduce((sum, tx) => sum + tx.amount, 0);
  const balance = income - expenses;
  const incomeHistory = periodTransactions.filter((tx) => tx.type === 'receita')
    .sort((a, b) => b.date.localeCompare(a.date));
  const todayIncome = incomeHistory.filter((tx) => tx.date === localDateString())
    .reduce((sum, tx) => sum + tx.amount, 0);
  const salary = incomeHistory.filter((tx) => tx.category.toLocaleLowerCase('pt-BR') === 'salário')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const saveIncome = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedAmount = amount.trim();
    const normalizedAmount = trimmedAmount.includes(',')
      ? trimmedAmount.replace(/\./g, '').replace(',', '.')
      : trimmedAmount;
    const value = Number(normalizedAmount);
    if (!Number.isFinite(value) || value <= 0 || !date) {
      setError('Informe um valor válido e uma data.');
      return;
    }

    addTransaction({
      description: description.trim() || category,
      amount: value,
      type: 'receita',
      category,
      account: state.accounts[0]?.name ?? '',
      date,
      status: 'pago',
      icon: 'payments',
    });
    setAmount('');
    setDescription('');
    setDate(localDateString());
    setError('');
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-headline text-[24px] leading-8 font-semibold text-on-surface">Ganhos do mês</h2>
          <p className="mt-1 text-[14px] text-on-surface-muted">Registre salários e outras entradas de dinheiro.</p>
        </div>
        <label className="flex flex-col gap-1.5 text-[13px] text-on-surface-muted">
          Mês
          <select
            value={selectedPeriod}
            onChange={(event) => setSelectedPeriod(event.target.value)}
            className="rounded-xl bg-surface-card border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface"
          >
            {availablePeriods.map((period) => <option key={period} value={period}>{getPeriodLabel(period)}</option>)}
          </select>
        </label>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <article className="rounded-2xl bg-surface-card border border-outline p-5 flex items-center gap-4">
          <span className="w-11 h-11 rounded-xl bg-success-container text-on-success-container inline-flex items-center justify-center">
            <Wallet className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[13px] text-on-surface-muted">Ganhos registrados</p>
            <p className="mt-1 text-[22px] font-semibold text-on-surface tabular-nums">{formatCurrency(income, state.profile.currency, state.profile.hideBalances)}</p>
          </div>
        </article>
        <article className="rounded-2xl bg-surface-card border border-outline p-5 flex items-center gap-4">
          <span className="w-11 h-11 rounded-xl bg-info-container text-on-info-container inline-flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[13px] text-on-surface-muted">Ganhos hoje</p>
            <p className="mt-1 text-[22px] font-semibold text-on-surface tabular-nums">
              {formatCurrency(todayIncome, state.profile.currency, state.profile.hideBalances)}
            </p>
          </div>
        </article>
        <article className="rounded-2xl bg-surface-card border border-outline p-5 flex items-center gap-4">
          <span className="w-11 h-11 rounded-xl bg-success-container text-on-success-container inline-flex items-center justify-center shrink-0">
            <ArrowUpRight className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[13px] text-on-surface-muted">Salário no mês</p>
            <p className="mt-1 text-[22px] font-semibold text-on-surface tabular-nums">
              {formatCurrency(salary, state.profile.currency, state.profile.hideBalances)}
            </p>
          </div>
        </article>
        <article className="rounded-2xl bg-surface-card border border-outline p-5 flex items-center gap-4">
          <span className={`w-11 h-11 rounded-xl inline-flex items-center justify-center ${balance >= 0 ? 'bg-success-container text-on-success-container' : 'bg-error-container text-on-error-container'}`}>
            {balance >= 0 ? <ArrowUpRight className="w-5 h-5" aria-hidden="true" /> : <ArrowDownRight className="w-5 h-5" aria-hidden="true" />}
          </span>
          <div>
            <p className="text-[13px] text-on-surface-muted">Saldo do mês</p>
            <p className="mt-1 text-[22px] font-semibold text-on-surface tabular-nums">{formatCurrency(balance, state.profile.currency, state.profile.hideBalances)}</p>
          </div>
        </article>
      </section>

      <section className="rounded-2xl bg-surface-card border border-outline p-5 lg:p-6">
        <h3 className="font-title text-[18px] font-semibold text-on-surface">Histórico de ganhos</h3>
        <p className="mt-1 text-[13px] text-on-surface-muted">Entradas registradas no mês selecionado.</p>
        {incomeHistory.length ? (
          <ul className="mt-4 divide-y divide-outline">
            {incomeHistory.map((tx) => (
              <li key={tx.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-medium text-on-surface">{tx.description}</p>
                  <p className="text-[13px] text-on-surface-muted">{tx.category} · {formatDateBR(tx.date)}</p>
                </div>
                <span className="font-semibold text-primary tabular-nums">
                  {formatCurrency(tx.amount, state.profile.currency, state.profile.hideBalances)}
                </span>
              </li>
            ))}
          </ul>
        ) : <p className="mt-4 text-[14px] text-on-surface-muted">Nenhum ganho registrado neste mês.</p>}
      </section>

      <section className="rounded-2xl bg-surface-card border border-outline p-5 lg:p-6">
        <h3 className="font-title text-[18px] font-semibold text-on-surface">Adicionar ganho</h3>
        <p className="mt-1 text-[13px] text-on-surface-muted">O valor será incluído nas receitas e no saldo do mês.</p>
        <form onSubmit={saveIncome} className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5 text-[13px] text-on-surface-muted">
            Valor recebido
            <input
              required
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="Ex.: 3.500,00"
              className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[15px] text-on-surface focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] text-on-surface-muted">
            Origem do ganho
            <input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Ex.: Salário mensal"
              className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] text-on-surface-muted">
            Categoria
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface"
            >
              {getCategoryOptions('receita', state.categories).map((option) => <option key={option.name} value={option.name}>{option.name}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] text-on-surface-muted">
            Data
            <input
              type="date"
              required
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface"
            />
          </label>
          {error && <p role="alert" className="sm:col-span-2 text-[13px] text-error">{error}</p>}
          <div className="sm:col-span-2 flex justify-end">
            <button type="submit" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary font-medium hover:bg-primary-hover cursor-pointer">
              <Plus className="w-4 h-4" aria-hidden="true" />
              Adicionar ganho
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
