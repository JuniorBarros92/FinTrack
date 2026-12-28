import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import {
  exportTransactionsToCSV,
  formatCurrency,
  formatPercent,
  getPeriodLabel,
} from '../utils/format';

export function ReportsView() {
  const { state, selectedPeriod, getMonthlySeries, getExpenseBreakdown, showToast } = useFinance();
  const [range, setRange] = useState<'6m' | '3m' | '1m'>('6m');

  const currency = state.profile.currency;
  const hide = state.profile.hideBalances;

  const fullSeries = useMemo(() => getMonthlySeries(), [getMonthlySeries]);
  const visibleSeries = useMemo(() => {
    if (range === '3m') return fullSeries.slice(-3);
    if (range === '1m') return fullSeries.filter((s) => s.period === selectedPeriod);
    return fullSeries;
  }, [fullSeries, range, selectedPeriod]);

  const totalIncome = visibleSeries.reduce((s, m) => s + m.income, 0);
  const totalExpenses = visibleSeries.reduce((s, m) => s + m.expenses, 0);
  const totalSavings = totalIncome - totalExpenses;
  const avgSavingsRate = totalIncome > 0 ? (totalSavings / totalIncome) * 100 : 0;

  const breakdown = useMemo(() => {
    if (range === '1m') return getExpenseBreakdown(selectedPeriod);
    const allowedPeriods = new Set(visibleSeries.map((v) => v.period));
    const totals = new Map<string, number>();
    let grand = 0;
    state.transactions.forEach((tx) => {
      if (
        tx.type === 'despesa' &&
        tx.category !== 'Transferência' &&
        allowedPeriods.has(tx.date.slice(0, 7))
      ) {
        totals.set(tx.category, (totals.get(tx.category) ?? 0) + tx.amount);
        grand += tx.amount;
      }
    });
    const fallback = ['#10B981', '#4D8EFF', '#F59E0B', '#FF5451', '#A5ABBF'];
    return Array.from(totals.entries())
      .map(([category, amount], i) => ({
        category,
        amount,
        percentage: grand > 0 ? (amount / grand) * 100 : 0,
        color: state.categories.find((c) => c.name === category)?.color ?? fallback[i % fallback.length],
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [range, selectedPeriod, visibleSeries, state.transactions, state.categories, getExpenseBreakdown]);

  const maxCategoryAmount = Math.max(...breakdown.map((b) => b.amount), 1);

  const handleExport = () => {
    const allowedPeriods = new Set(visibleSeries.map((v) => v.period));
    const txs = state.transactions.filter((t) => allowedPeriods.has(t.date.slice(0, 7)));
    exportTransactionsToCSV(txs, `fintrack-relatorio-${range}.csv`);
    showToast('Relatório CSV exportado!');
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-headline text-[24px] leading-8 font-semibold tracking-[-0.3px] text-on-surface">
            Relatórios e análises
          </h2>
          <p className="font-body text-[14px] text-on-surface-muted">
            Visão consolidada de fluxo de caixa, taxa de poupança e distribuição de gastos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-surface-card border border-outline rounded-xl">
            {(
              [
                { id: '6m', label: '6 meses' },
                { id: '3m', label: 'Trimestre' },
                { id: '1m', label: getPeriodLabel(selectedPeriod).split(' ')[0] },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  range === opt.id
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-card border border-outline-strong text-on-surface hover:bg-surface-elevated font-label text-[14px] font-medium transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Exportar
          </button>
        </div>
      </section>

      {/* Summary KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <article className="bg-surface-card border border-outline rounded-2xl p-5 flex flex-col gap-1">
          <span className="text-[13px] text-on-surface-muted">Receitas acumuladas</span>
          <span className="font-headline text-[20px] font-semibold text-primary tabular-nums">
            {formatCurrency(totalIncome, currency, hide)}
          </span>
        </article>
        <article className="bg-surface-card border border-outline rounded-2xl p-5 flex flex-col gap-1">
          <span className="text-[13px] text-on-surface-muted">Despesas acumuladas</span>
          <span className="font-headline text-[20px] font-semibold text-error tabular-nums">
            {formatCurrency(totalExpenses, currency, hide)}
          </span>
        </article>
        <article className="bg-surface-card border border-outline rounded-2xl p-5 flex flex-col gap-1">
          <span className="text-[13px] text-on-surface-muted">Economia líquida</span>
          <span className="font-headline text-[20px] font-semibold text-on-surface tabular-nums">
            {formatCurrency(totalSavings, currency, hide)}
          </span>
        </article>
        <article className="bg-surface-card border border-outline rounded-2xl p-5 flex flex-col gap-1">
          <span className="text-[13px] text-on-surface-muted">Taxa média de poupança</span>
          <span className="font-headline text-[20px] font-semibold text-info tabular-nums">
            {formatPercent(avgSavingsRate)}
          </span>
        </article>
      </section>

      {/* Two-Column Breakdown */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Category Horizontal Bars */}
        <article className="xl:col-span-5 bg-surface-card border border-outline rounded-2xl p-6 flex flex-col gap-5">
          <header>
            <h3 className="font-title text-[18px] font-semibold text-on-surface">
              Gastos por categoria
            </h3>
            <p className="font-body text-[13px] text-on-surface-muted">
              Participação acumulada no período selecionado
            </p>
          </header>

          <ul className="flex flex-col gap-4">
            {breakdown.map((item) => (
              <li key={item.category} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-medium text-on-surface">{item.category}</span>
                  <span className="text-on-surface-muted tabular-nums">
                    {formatCurrency(item.amount, currency, hide)} ({formatPercent(item.percentage)})
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-surface-elevated overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(3, (item.amount / maxCategoryAmount) * 100)}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </article>

        {/* Monthly Comparison Table */}
        <article className="xl:col-span-7 bg-surface-card border border-outline rounded-2xl p-6 flex flex-col gap-4">
          <header>
            <h3 className="font-title text-[18px] font-semibold text-on-surface">
              Comparativo mensal
            </h3>
            <p className="font-body text-[13px] text-on-surface-muted">
              Receitas, despesas e taxa de economia mês a mês
            </p>
          </header>

          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full text-left border-collapse min-w-[500px]">
              <thead>
                <tr className="border-b border-outline text-on-surface-muted">
                  <th scope="col" className="py-3 pr-4 font-label text-[12px] font-medium">
                    Período
                  </th>
                  <th scope="col" className="py-3 px-3 font-label text-[12px] font-medium text-right">
                    Receitas
                  </th>
                  <th scope="col" className="py-3 px-3 font-label text-[12px] font-medium text-right">
                    Despesas
                  </th>
                  <th scope="col" className="py-3 px-3 font-label text-[12px] font-medium text-right">
                    Economia
                  </th>
                  <th scope="col" className="py-3 pl-3 font-label text-[12px] font-medium text-right">
                    Taxa
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {visibleSeries.map((row) => {
                  const rate = row.income > 0 ? (row.savings / row.income) * 100 : 0;
                  return (
                    <tr key={row.period} className="hover:bg-surface-elevated/50 transition-colors">
                      <td className="py-3.5 pr-4 font-label text-[14px] font-medium text-on-surface">
                        {row.label}
                      </td>
                      <td className="py-3.5 px-3 text-right text-[13px] text-primary tabular-nums">
                        {formatCurrency(row.income, currency, hide)}
                      </td>
                      <td className="py-3.5 px-3 text-right text-[13px] text-error tabular-nums">
                        {formatCurrency(row.expenses, currency, hide)}
                      </td>
                      <td className="py-3.5 px-3 text-right text-[13px] font-medium text-on-surface tabular-nums">
                        {formatCurrency(row.savings, currency, hide)}
                      </td>
                      <td className="py-3.5 pl-3 text-right text-[13px] text-info font-medium tabular-nums">
                        {formatPercent(rate)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    </div>
  );
}
