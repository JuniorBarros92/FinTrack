import { Calendar, ChevronDown, Pencil, Plus, Trash2, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatPercent, getPeriodLabel } from '../utils/format';
import { CategoryIcon } from '../utils/icons';

export function BudgetsView() {
  const {
    state,
    selectedPeriod,
    setSelectedPeriod,
    availablePeriods,
    getCategorySpent,
    setBudgetLimit,
    deleteBudget,
  } = useFinance();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [category, setCategory] = useState('');
  const [limit, setLimit] = useState('');

  const currency = state.profile.currency;
  const hide = state.profile.hideBalances;

  const expenseCategories = useMemo(
    () => state.categories.filter((c) => c.type === 'despesa'),
    [state.categories]
  );

  const items = useMemo(
    () =>
      state.budgets.map((bud) => {
        const spent = getCategorySpent(bud.category, selectedPeriod);
        const pct = bud.limit > 0 ? (spent / bud.limit) * 100 : 0;
        const cat = state.categories.find((c) => c.name === bud.category);
        return { ...bud, spent, pct, cat };
      }),
    [state.budgets, state.categories, getCategorySpent, selectedPeriod]
  );

  const totalBudget = items.reduce((s, i) => s + i.limit, 0);
  const totalSpent = items.reduce((s, i) => s + i.spent, 0);
  const totalPct = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  const openNew = () => {
    const unused = expenseCategories.find((c) => !state.budgets.some((b) => b.category === c.name));
    setCategory(unused?.name ?? expenseCategories[0]?.name ?? 'Alimentação');
    setLimit('1000');
    setIsModalOpen(true);
  };

  const openEdit = (catName: string, currentLimit: number) => {
    setCategory(catName);
    setLimit(currentLimit.toFixed(2));
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(limit.replace(',', '.'));
    if (!category || Number.isNaN(num) || num <= 0) return;
    setBudgetLimit(category, num);
    setIsModalOpen(false);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-headline text-[24px] leading-8 font-semibold tracking-[-0.3px] text-on-surface">
            Orçamentos
          </h2>
          <p className="font-body text-[14px] text-on-surface-muted">
            Defina tetos de gasto por categoria e evite surpresas no fim do mês.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex items-center">
            <Calendar
              className="w-4 h-4 text-on-surface-muted absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              aria-label="Selecionar período"
              className="appearance-none rounded-xl bg-surface-card border border-outline-strong pl-9 pr-8 py-2.5 text-[14px] font-medium text-on-surface focus:border-primary focus:outline-none cursor-pointer"
            >
              {availablePeriods.map((p) => (
                <option key={p} value={p}>
                  {getPeriodLabel(p)}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-4 h-4 text-on-surface-muted absolute right-2.5 pointer-events-none"
              aria-hidden="true"
            />
          </div>

          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover font-label text-[14px] font-medium transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Definir limite
          </button>
        </div>
      </section>

      {/* Overall Summary */}
      <section className="bg-surface-card border border-outline rounded-2xl p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-label text-[13px] text-on-surface-muted">Orçamento total do mês</p>
            <p className="font-headline text-[24px] font-semibold text-on-surface tabular-nums">
              {formatCurrency(totalSpent, currency, hide)}{' '}
              <span className="text-[16px] font-normal text-on-surface-muted">
                de {formatCurrency(totalBudget, currency, hide)}
              </span>
            </p>
          </div>
          <span
            className={`font-label text-[14px] font-semibold tabular-nums ${
              totalPct >= 100 ? 'text-error' : totalPct >= 80 ? 'text-warning' : 'text-primary'
            }`}
          >
            {formatPercent(totalPct)} utilizado
          </span>
        </div>

        <div className="w-full h-3 rounded-full bg-surface-elevated overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              totalPct >= 100 ? 'bg-error' : totalPct >= 80 ? 'bg-warning' : 'bg-primary'
            }`}
            style={{ width: `${Math.min(100, totalPct)}%` }}
          />
        </div>
      </section>

      {/* Budget Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => {
          const remaining = item.limit - item.spent;
          const isOver = remaining < 0;
          const isWarn = !isOver && item.pct >= 80;
          const statusColor = isOver ? 'bg-error' : isWarn ? 'bg-warning' : 'bg-primary';
          const statusText = isOver ? 'text-error' : isWarn ? 'text-warning' : 'text-primary';

          return (
            <article
              key={item.id}
              className="bg-surface-card border border-outline rounded-2xl p-5 flex flex-col gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: item.cat?.color ?? '#10B981' }}
                  >
                    <CategoryIcon icon={item.cat?.icon} className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-title text-[16px] font-semibold text-on-surface truncate">
                      {item.category}
                    </h3>
                    <p className={`font-body text-[13px] tabular-nums ${statusText}`}>
                      {isOver
                        ? `Excedido em ${formatCurrency(Math.abs(remaining), currency, hide)}`
                        : `Restam ${formatCurrency(remaining, currency, hide)}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(item.category, item.limit)}
                    aria-label={`Editar orçamento de ${item.category}`}
                    className="p-2 rounded-lg text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteBudget(item.id)}
                    aria-label={`Remover orçamento de ${item.category}`}
                    className="p-2 rounded-lg text-on-surface-muted hover:text-error hover:bg-error-container/50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="w-full h-2.5 rounded-full bg-surface-elevated overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${statusColor}`}
                    style={{ width: `${Math.min(100, item.pct)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[13px] tabular-nums">
                  <span className="text-on-surface-muted">
                    {formatCurrency(item.spent, currency, hide)} de{' '}
                    {formatCurrency(item.limit, currency, hide)}
                  </span>
                  <span className={`font-semibold ${statusText}`}>
                    {Math.round(item.pct)}%
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Budget Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface/80 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-surface-card border border-outline-strong rounded-2xl p-6 flex flex-col gap-5 shadow-2xl">
            <header className="flex items-center justify-between">
              <h3 className="font-headline text-[20px] font-semibold text-on-surface">
                Definir orçamento
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Fechar"
                className="p-2 rounded-lg text-on-surface-muted hover:bg-surface-elevated cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            <form onSubmit={handleSave} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] text-on-surface-muted">Categoria</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none cursor-pointer"
                >
                  {expenseCategories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] text-on-surface-muted">Limite mensal (R$)</span>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={limit}
                  onChange={(e) => setLimit(e.target.value)}
                  className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface tabular-nums focus:border-primary focus:outline-none"
                />
              </label>

              <footer className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-surface-elevated border border-outline-strong text-[14px] font-medium text-on-surface cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover text-[14px] font-medium cursor-pointer"
                >
                  Salvar limite
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
