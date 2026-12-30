import {
  Calendar,
  ChevronDown,
  PiggyBank,
  Plus,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { DailyExpensesCard } from '../components/DailyExpensesCard';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDateBR,
  formatPercent,
  formatSignedCurrency,
  getPeriodLabel,
} from '../utils/format';
import { CategoryIcon } from '../utils/icons';

const DONUT_RADIUS = 46;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS; // ~289.03

export function DashboardView() {
  const {
    state,
    selectedPeriod,
    setSelectedPeriod,
    availablePeriods,
    setActiveRoute,
    openEditTxModal,
    openNewTxModal,
    getPeriodSummary,
    getMonthlySeries,
    getExpenseBreakdown,
  } = useFinance();

  const [hoveredBar, setHoveredBar] = useState<string | null>(null);
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);

  const summary = useMemo(() => getPeriodSummary(selectedPeriod), [getPeriodSummary, selectedPeriod]);
  const monthlySeries = useMemo(() => getMonthlySeries(), [getMonthlySeries]);
  const expenseBreakdown = useMemo(
    () => getExpenseBreakdown(selectedPeriod),
    [getExpenseBreakdown, selectedPeriod]
  );

  const recentTransactions = useMemo(() => {
    const inPeriod = state.transactions
      .filter((t) => t.date.slice(0, 7) === selectedPeriod && t.category !== 'Transferência')
      .sort((a, b) => b.date.localeCompare(a.date));
    return inPeriod.slice(0, 5);
  }, [state.transactions, selectedPeriod]);

  const maxBarValue = useMemo(() => {
    const max = Math.max(
      ...monthlySeries.map((m) => Math.max(m.income, m.expenses)),
      1
    );
    return max * 1.12;
  }, [monthlySeries]);

  const totalExpenses = useMemo(
    () => expenseBreakdown.reduce((sum, item) => sum + item.amount, 0),
    [expenseBreakdown]
  );

  const donutSegments = useMemo(() => {
    let offset = 0;
    return expenseBreakdown.map((item) => {
      const fraction = totalExpenses > 0 ? item.amount / totalExpenses : 0;
      const dashLength = fraction * DONUT_CIRCUMFERENCE;
      const seg = { ...item, dashLength, offset };
      offset += dashLength;
      return seg;
    });
  }, [expenseBreakdown, totalExpenses]);

  const activeDonutItem = hoveredCategory
    ? expenseBreakdown.find((i) => i.category === hoveredCategory)
    : null;

  const currency = state.profile.currency;
  const hide = state.profile.hideBalances;

  return (
    <div className="flex flex-col gap-6">
      <section className="finance-hero">
        <div className="hero-pattern" aria-hidden="true">
          <svg viewBox="0 0 480 260" fill="none" preserveAspectRatio="xMidYMid slice">
            {Array.from({ length: 13 }, (_, index) => (
              <path key={index} d={`M ${90 + index * 13} 290 C ${80 + index * 13} 140, ${270 + index * 12} 150, ${350 + index * 12} -35`}
                stroke="currentColor" strokeWidth="1" />
            ))}
          </svg>
        </div>
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-2">
            <p className="text-[13px] font-medium text-emerald-100/80">Olá, {state.profile.firstName}!</p>
            <h2 className="text-[28px] sm:text-[34px] leading-tight font-bold tracking-[-1px] text-white">Despesas do mês</h2>
            <p className="text-[32px] sm:text-[40px] font-semibold tracking-[-1.5px] text-white tabular-nums">
              {formatCurrency(summary.expenses, currency, hide)}
            </p>
            <button type="button" onClick={() => openNewTxModal({ type: 'despesa' })}
              className="mt-2 self-start inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-[14px] font-semibold text-emerald-950 hover:bg-emerald-50 transition-colors">
              <Plus className="w-4 h-4" aria-hidden="true" /> Registrar despesa
            </button>
          </div>
        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="period-select" className="sr-only">
            Selecionar período mensal
          </label>
          <div className="relative flex items-center">
            <Calendar
              className="w-[18px] h-[18px] text-emerald-100 absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <select
              id="period-select"
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="hero-select appearance-none rounded-xl pl-10 pr-9 py-2.5 text-[14px] font-label font-medium text-white focus:ring-2 focus:ring-emerald-300 focus:outline-none cursor-pointer"
            >
              {availablePeriods.map((period) => (
                <option key={period} value={period}>
                  {getPeriodLabel(period)}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-4 h-4 text-emerald-100 absolute right-3 pointer-events-none"
              aria-hidden="true"
            />
          </div>
        </div>
        </div>
      </section>

      <DailyExpensesCard />

      {/* 4 KPI Cards Row */}
      <section
        aria-label="Resumo financeiro do mês"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch"
      >
        {/* KPI 1: Saldo total */}
        <article className="h-full bg-surface-card text-on-surface-card border border-outline rounded-2xl p-5 lg:p-6 flex flex-col justify-between gap-4 transition-colors hover:border-outline-strong">
          <header className="flex items-center justify-between gap-2">
            <h3 className="font-label text-[14px] leading-5 font-medium text-on-surface-muted">
              Saldo total
            </h3>
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-primary-container text-on-primary-container shrink-0">
              <Wallet className="w-5 h-5" aria-hidden="true" />
            </span>
          </header>
          <div className="flex flex-col gap-1">
            <p className="font-headline text-[20px] leading-7 font-semibold tracking-[-0.2px] text-on-surface tabular-nums">
              {formatCurrency(summary.totalBalance, currency, hide)}
            </p>
            <p
              className={`font-body text-[13px] leading-5 tabular-nums ${
                summary.balanceTrendPositive ? 'text-primary' : 'text-error'
              }`}
            >
              {summary.balanceTrendText}
            </p>
          </div>
        </article>

        {/* KPI 2: Receitas do mês */}
        <article className="h-full bg-surface-card text-on-surface-card border border-outline rounded-2xl p-5 lg:p-6 flex flex-col justify-between gap-4 transition-colors hover:border-outline-strong">
          <header className="flex items-center justify-between gap-2">
            <h3 className="font-label text-[14px] leading-5 font-medium text-on-surface-muted">
              Receitas do mês
            </h3>
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-success-container text-on-success-container shrink-0">
              <TrendingUp className="w-5 h-5" aria-hidden="true" />
            </span>
          </header>
          <div className="flex flex-col gap-1">
            <p className="font-headline text-[20px] leading-7 font-semibold tracking-[-0.2px] text-on-surface tabular-nums">
              {formatCurrency(summary.income, currency, hide)}
            </p>
            <p
              className={`font-body text-[13px] leading-5 tabular-nums ${
                summary.incomeTrendPositive ? 'text-primary' : 'text-error'
              }`}
            >
              {summary.incomeTrendText}
            </p>
          </div>
        </article>

        {/* KPI 3: Despesas do mês */}
        <article className="h-full bg-surface-card text-on-surface-card border border-outline rounded-2xl p-5 lg:p-6 flex flex-col justify-between gap-4 transition-colors hover:border-outline-strong">
          <header className="flex items-center justify-between gap-2">
            <h3 className="font-label text-[14px] leading-5 font-medium text-on-surface-muted">
              Despesas do mês
            </h3>
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-error-container text-on-error-container shrink-0">
              <TrendingDown className="w-5 h-5" aria-hidden="true" />
            </span>
          </header>
          <div className="flex flex-col gap-1">
            <p className="font-headline text-[20px] leading-7 font-semibold tracking-[-0.2px] text-on-surface tabular-nums">
              {formatCurrency(summary.expenses, currency, hide)}
            </p>
            <p
              className={`font-body text-[13px] leading-5 tabular-nums ${
                summary.expenseTrendPositive ? 'text-error' : 'text-error'
              }`}
            >
              {summary.expenseTrendText}
            </p>
          </div>
        </article>

        {/* KPI 4: Economia mensal */}
        <article className="h-full bg-surface-card text-on-surface-card border border-outline rounded-2xl p-5 lg:p-6 flex flex-col justify-between gap-4 transition-colors hover:border-outline-strong">
          <header className="flex items-center justify-between gap-2">
            <h3 className="font-label text-[14px] leading-5 font-medium text-on-surface-muted">
              Economia mensal
            </h3>
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-info-container text-on-info-container shrink-0">
              <PiggyBank className="w-5 h-5" aria-hidden="true" />
            </span>
          </header>
          <div className="flex flex-col gap-1">
            <p className="font-headline text-[20px] leading-7 font-semibold tracking-[-0.2px] text-on-surface tabular-nums">
              {formatCurrency(summary.savings, currency, hide)}
            </p>
            <p className="font-body text-[13px] leading-5 text-on-surface-muted tabular-nums">
              {summary.income > 0
                ? `${formatPercent(summary.savingsRate)} da receita poupada`
                : 'Sem receitas no período'}
            </p>
          </div>
        </article>
      </section>

      {/* Charts Row (7 cols + 5 cols) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Receitas vs. Despesas Bar Chart */}
        <article className="xl:col-span-7 bg-surface-card border border-outline rounded-2xl p-6 flex flex-col gap-6">
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-title text-[18px] leading-6 font-semibold tracking-[-0.1px] text-on-surface">
                Receitas vs. Despesas
              </h3>
              <p className="font-body text-[13px] leading-5 text-on-surface-muted">
                Evolução comparativa dos últimos 6 meses
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" aria-hidden="true" />
                <span className="font-label text-[12px] font-medium text-on-surface-muted">
                  Receitas
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-error" aria-hidden="true" />
                <span className="font-label text-[12px] font-medium text-on-surface-muted">
                  Despesas
                </span>
              </div>
            </div>
          </header>

          {/* Interactive Bar Chart */}
          <div className="flex-1 flex flex-col justify-end min-h-[240px] relative">
            <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-52 pt-4 border-b border-outline pb-2 relative">
              {monthlySeries.map((item) => {
                const incPct = Math.max((item.income / maxBarValue) * 100, item.income > 0 ? 4 : 0);
                const expPct = Math.max((item.expenses / maxBarValue) * 100, item.expenses > 0 ? 4 : 0);
                const isSelected = item.period === selectedPeriod;
                const isHovered = hoveredBar === item.period;

                return (
                  <button
                    key={item.period}
                    type="button"
                    onClick={() => setSelectedPeriod(item.period)}
                    onMouseEnter={() => setHoveredBar(item.period)}
                    onMouseLeave={() => setHoveredBar(null)}
                    onFocus={() => setHoveredBar(item.period)}
                    onBlur={() => setHoveredBar(null)}
                    aria-label={`${item.label}: Receitas ${formatCurrency(item.income, currency, hide)}, Despesas ${formatCurrency(item.expenses, currency, hide)}`}
                    className={`relative flex flex-col items-center gap-2 h-full justify-end rounded-lg px-1 pt-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      isHovered || isSelected ? 'bg-surface-elevated/40' : ''
                    }`}
                  >
                    {isHovered && (
                      <div className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full z-20 bg-surface-elevated border border-outline-strong rounded-xl px-3 py-2 shadow-xl whitespace-nowrap text-left">
                        <p className="font-label text-[12px] font-semibold text-on-surface mb-1">
                          {item.label}
                        </p>
                        <p className="font-body text-[12px] text-primary tabular-nums">
                          Receitas: {formatCurrency(item.income, currency, hide)}
                        </p>
                        <p className="font-body text-[12px] text-error tabular-nums">
                          Despesas: {formatCurrency(item.expenses, currency, hide)}
                        </p>
                        <p className="font-body text-[12px] text-on-surface-muted tabular-nums mt-0.5 pt-0.5 border-t border-outline">
                          Saldo: {formatCurrency(item.savings, currency, hide)}
                        </p>
                      </div>
                    )}
                    <div className="flex items-end gap-1.5 w-full justify-center h-full">
                      <div
                        className={`w-3 sm:w-4 rounded-t-sm bg-primary transition-all duration-200 ${
                          isHovered || isSelected ? 'opacity-100' : 'opacity-85'
                        }`}
                        style={{ height: `${incPct}%` }}
                      />
                      <div
                        className={`w-3 sm:w-4 rounded-t-sm bg-error transition-all duration-200 ${
                          isHovered || isSelected ? 'opacity-100' : 'opacity-85'
                        }`}
                        style={{ height: `${expPct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-6 gap-2 sm:gap-4 pt-2 text-center">
              {monthlySeries.map((item) => {
                const isSelected = item.period === selectedPeriod;
                return (
                  <span
                    key={item.period}
                    className={`font-label text-[12px] leading-4 font-medium ${
                      isSelected ? 'text-on-surface font-semibold' : 'text-on-surface-muted'
                    }`}
                  >
                    {item.shortLabel}
                  </span>
                );
              })}
            </div>
          </div>
        </article>

        {/* Despesas por Categoria Donut Chart */}
        <article className="xl:col-span-5 bg-surface-card border border-outline rounded-2xl p-6 flex flex-col gap-6">
          <header>
            <h3 className="font-title text-[18px] leading-6 font-semibold tracking-[-0.1px] text-on-surface">
              Despesas por categoria
            </h3>
            <p className="font-body text-[13px] leading-5 text-on-surface-muted">
              Distribuição de {getPeriodLabel(selectedPeriod).toLowerCase()}
            </p>
          </header>

          {expenseBreakdown.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 gap-3">
              <p className="text-[14px] text-on-surface-muted">
                Nenhuma despesa registrada neste período.
              </p>
              <button
                type="button"
                onClick={() => openNewTxModal({ type: 'despesa', date: `${selectedPeriod}-15` })}
                className="px-4 py-2 rounded-xl bg-surface-elevated border border-outline-strong text-[13px] font-medium text-on-surface hover:border-primary transition-colors cursor-pointer"
              >
                Adicionar despesa
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row xl:flex-col 2xl:flex-row items-center gap-6 flex-1">
              {/* SVG Donut */}
              <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
                <svg
                  viewBox="0 0 120 120"
                  className="w-full h-full -rotate-90"
                  role="img"
                  aria-label="Gráfico de despesas por categoria"
                >
                  <circle
                    cx="60"
                    cy="60"
                    r={DONUT_RADIUS}
                    fill="none"
                    className="stroke-surface-elevated"
                    strokeWidth="14"
                  />
                  {donutSegments.map((seg) => {
                    const isDimmed = hoveredCategory !== null && hoveredCategory !== seg.category;
                    return (
                      <circle
                        key={seg.category}
                        cx="60"
                        cy="60"
                        r={DONUT_RADIUS}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth={hoveredCategory === seg.category ? '16' : '14'}
                        strokeDasharray={`${seg.dashLength} ${DONUT_CIRCUMFERENCE}`}
                        strokeDashoffset={-seg.offset}
                        className="transition-all duration-150 cursor-pointer"
                        style={{ opacity: isDimmed ? 0.35 : 1 }}
                        onMouseEnter={() => setHoveredCategory(seg.category)}
                        onMouseLeave={() => setHoveredCategory(null)}
                      />
                    );
                  })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                  <span className="font-label text-[12px] font-semibold text-on-surface-muted truncate max-w-full">
                    {activeDonutItem ? activeDonutItem.category : 'Total'}
                  </span>
                  <span className="font-title text-[16px] leading-5 font-semibold text-on-surface tabular-nums">
                    {formatCompactCurrency(
                      activeDonutItem ? activeDonutItem.amount : totalExpenses,
                      currency,
                      hide
                    )}
                  </span>
                </div>
              </div>

              {/* Legend List */}
              <ul className="w-full flex flex-col gap-2">
                {donutSegments.slice(0, 6).map((seg) => {
                  const isActive = hoveredCategory === seg.category;
                  return (
                    <li key={seg.category}>
                      <button
                        type="button"
                        onMouseEnter={() => setHoveredCategory(seg.category)}
                        onMouseLeave={() => setHoveredCategory(null)}
                        onClick={() => setActiveRoute('transacoes')}
                        className={`w-full flex items-center justify-between gap-2 px-2 py-1 -mx-2 rounded-lg transition-colors cursor-pointer ${
                          isActive ? 'bg-surface-elevated/70' : 'hover:bg-surface-elevated/40'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: seg.color }}
                            aria-hidden="true"
                          />
                          <span className="font-body text-[13px] leading-5 text-on-surface truncate">
                            {seg.category}
                          </span>
                        </div>
                        <span className="font-body text-[13px] leading-5 text-on-surface-muted tabular-nums whitespace-nowrap">
                          {formatCurrency(seg.amount, currency, hide)} ({seg.percentage}%)
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </article>
      </section>

      {/* Bottom Row: Últimas Transações (7 cols) + Metas Financeiras (5 cols) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Últimas Transações */}
        <article className="xl:col-span-7 bg-surface-card border border-outline rounded-2xl p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-title text-[18px] leading-6 font-semibold tracking-[-0.1px] text-on-surface">
                Últimas transações
              </h3>
              <p className="font-body text-[13px] leading-5 text-on-surface-muted">
                Movimentações recentes nas suas contas e cartões
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveRoute('transacoes')}
              className="font-label text-[14px] font-medium text-primary hover:text-primary-hover transition-colors whitespace-nowrap cursor-pointer"
            >
              Ver todas
            </button>
          </header>

          {recentTransactions.length === 0 ? (
            <div className="py-10 text-center flex flex-col items-center gap-3">
              <p className="text-[14px] text-on-surface-muted">
                Sem transações registradas em {getPeriodLabel(selectedPeriod)}.
              </p>
              <button
                type="button"
                onClick={() => openNewTxModal({ date: `${selectedPeriod}-15` })}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-[14px] font-medium hover:bg-primary-hover transition-colors cursor-pointer"
              >
                Registrar transação
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-left border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-outline text-on-surface-muted">
                    <th scope="col" className="py-3 pr-4 font-label text-[12px] font-medium">
                      Descrição
                    </th>
                    <th scope="col" className="py-3 px-4 font-label text-[12px] font-medium">
                      Categoria
                    </th>
                    <th scope="col" className="py-3 px-4 font-label text-[12px] font-medium">
                      Data
                    </th>
                    <th scope="col" className="py-3 pl-4 font-label text-[12px] font-medium text-right">
                      Valor
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {recentTransactions.map((tx) => {
                    const isIncome = tx.type === 'receita';
                    return (
                      <tr
                        key={tx.id}
                        onClick={() => openEditTxModal(tx)}
                        className="hover:bg-surface-elevated transition-colors duration-150 cursor-pointer"
                      >
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`w-8 h-8 rounded-lg inline-flex items-center justify-center shrink-0 ${
                                isIncome
                                  ? 'bg-success-container text-on-success-container'
                                  : 'bg-error-container text-on-error-container'
                              }`}
                            >
                              <CategoryIcon icon={tx.icon} />
                            </span>
                            <span className="font-label text-[14px] font-medium text-on-surface truncate max-w-[230px]">
                              {tx.description}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-body text-[13px] text-on-surface-muted whitespace-nowrap">
                            {tx.category}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-body text-[13px] text-on-surface-muted tabular-nums whitespace-nowrap">
                            {formatDateBR(tx.date)}
                          </span>
                        </td>
                        <td className="py-3.5 pl-4 text-right">
                          <span
                            className={`font-label text-[14px] font-medium tabular-nums whitespace-nowrap ${
                              isIncome ? 'text-primary' : 'text-error'
                            }`}
                          >
                            {formatSignedCurrency(tx.amount, tx.type, currency, hide)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </article>

        {/* Resumo de Metas Financeiras */}
        <article className="xl:col-span-5 bg-surface-card border border-outline rounded-2xl p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-title text-[18px] leading-6 font-semibold tracking-[-0.1px] text-on-surface">
                Metas financeiras
              </h3>
              <p className="font-body text-[13px] leading-5 text-on-surface-muted">
                Progresso dos seus objetivos ativos
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveRoute('metas')}
              className="font-label text-[14px] font-medium text-primary hover:text-primary-hover transition-colors whitespace-nowrap cursor-pointer"
            >
              Gerenciar
            </button>
          </header>

          <div className="flex flex-col gap-4 flex-1 justify-between">
            {state.goals.slice(0, 3).map((goal) => {
              const pct = goal.targetAmount > 0
                ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
                : 0;
              const barColor =
                goal.colorToken === 'info'
                  ? 'bg-info'
                  : goal.colorToken === 'warning'
                  ? 'bg-warning'
                  : 'bg-primary';
              const textColor =
                goal.colorToken === 'info'
                  ? 'text-info'
                  : goal.colorToken === 'warning'
                  ? 'text-warning'
                  : 'text-primary';

              return (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => setActiveRoute('metas')}
                  className="text-left p-4 rounded-xl bg-surface border border-outline hover:border-outline-strong transition-colors flex flex-col gap-2 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-title text-[16px] leading-6 font-semibold text-on-surface truncate">
                        {goal.name}
                      </h4>
                      <p className="font-body text-[13px] leading-5 text-on-surface-muted">
                        Prazo: {formatDateBR(goal.deadline)}
                      </p>
                    </div>
                    <span className={`font-label text-[12px] font-semibold tabular-nums shrink-0 ${textColor}`}>
                      {pct}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-elevated overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="font-body text-[13px] leading-5 text-on-surface-muted tabular-nums">
                    {formatCurrency(goal.currentAmount, currency, hide)} de{' '}
                    {formatCurrency(goal.targetAmount, currency, hide)}
                  </p>
                </button>
              );
            })}
          </div>
        </article>
      </section>
    </div>
  );
}
