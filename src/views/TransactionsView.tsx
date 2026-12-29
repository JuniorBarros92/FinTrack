import {
  ArrowDownUp,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import {
  exportTransactionsToCSV,
  formatCurrency,
  formatDateBR,
  formatSignedCurrency,
  getPeriodLabel,
} from '../utils/format';
import { CategoryIcon } from '../utils/icons';
import { PAYMENT_METHOD_LABELS } from '../types/finance';

type SortKey = 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc';

export function TransactionsView() {
  const {
    state,
    availablePeriods,
    openNewTxModal,
    openEditTxModal,
    deleteTransaction,
    showToast,
  } = useFinance();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'receita' | 'despesa'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [accountFilter, setAccountFilter] = useState('all');
  const [periodFilter, setPeriodFilter] = useState('all');
  const [sortBy, setSortBy] = useState<SortKey>('date_desc');

  const currency = state.profile.currency;
  const hide = state.profile.hideBalances;

  const uniqueCategories = useMemo(() => {
    const set = new Set<string>(state.categories.map((c) => c.name));
    state.transactions.forEach((t) => set.add(t.category));
    return Array.from(set).sort();
  }, [state.categories, state.transactions]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.transactions
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
        if (accountFilter !== 'all' && tx.account !== accountFilter) return false;
        if (periodFilter !== 'all' && tx.date.slice(0, 7) !== periodFilter) return false;
        if (
          q &&
          !tx.description.toLowerCase().includes(q) &&
          !tx.category.toLowerCase().includes(q) &&
          !tx.account.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'date_desc') return b.date.localeCompare(a.date);
        if (sortBy === 'date_asc') return a.date.localeCompare(b.date);
        if (sortBy === 'amount_desc') return b.amount - a.amount;
        return a.amount - b.amount;
      });
  }, [state.transactions, search, typeFilter, categoryFilter, accountFilter, periodFilter, sortBy]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    filteredTransactions.forEach((tx) => {
      if (tx.category === 'Transferência') return;
      if (tx.type === 'receita') income += tx.amount;
      else expense += tx.amount;
    });
    return { income, expense, net: income - expense };
  }, [filteredTransactions]);

  const handleExport = () => {
    if (filteredTransactions.length === 0) {
      showToast('Nenhuma transação para exportar.', 'info');
      return;
    }
    exportTransactionsToCSV(filteredTransactions, `fintrack-transacoes-${periodFilter}.csv`);
    showToast('Arquivo CSV exportado!');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header Row */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-headline text-[24px] leading-8 font-semibold tracking-[-0.3px] text-on-surface">
            Transações
          </h2>
          <p className="font-body text-[14px] text-on-surface-muted">
            Consulte, filtre e gerencie todas as movimentações financeiras.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-card border border-outline-strong text-on-surface hover:bg-surface-elevated font-label text-[14px] font-medium transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={() => openNewTxModal()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover font-label text-[14px] font-medium transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Adicionar
          </button>
        </div>
      </section>

      {/* Filtered Summary Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        <article className="bg-surface-card border border-outline rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-label text-[13px] font-medium text-on-surface-muted">
            Receitas no filtro
          </span>
          <span className="font-headline text-[20px] font-semibold text-primary tabular-nums">
            {formatCurrency(totals.income, currency, hide)}
          </span>
        </article>
        <article className="bg-surface-card border border-outline rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-label text-[13px] font-medium text-on-surface-muted">
            Despesas no filtro
          </span>
          <span className="font-headline text-[20px] font-semibold text-error tabular-nums">
            {formatCurrency(totals.expense, currency, hide)}
          </span>
        </article>
        <article className="bg-surface-card border border-outline rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-label text-[13px] font-medium text-on-surface-muted">
            Resultado líquido ({filteredTransactions.length} itens)
          </span>
          <span
            className={`font-headline text-[20px] font-semibold tabular-nums ${
              totals.net >= 0 ? 'text-on-surface' : 'text-error'
            }`}
          >
            {formatCurrency(totals.net, currency, hide)}
          </span>
        </article>
      </section>

      {/* Filter Bar + Table */}
      <section className="bg-surface-card border border-outline rounded-2xl p-5 lg:p-6 flex flex-col gap-5">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por descrição, categoria ou conta..."
              className="w-full rounded-xl bg-surface border border-outline-strong pl-10 pr-4 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          {/* Segmented Type Filter */}
          <div className="flex items-center gap-1 p-1 bg-surface border border-outline rounded-xl shrink-0">
            {(
              [
                { id: 'all', label: 'Todas' },
                { id: 'receita', label: 'Receitas' },
                { id: 'despesa', label: 'Despesas' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTypeFilter(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  typeFilter === opt.id
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
            aria-label="Filtrar por período"
            className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2 text-[13px] text-on-surface focus:border-primary focus:outline-none cursor-pointer"
          >
            <option value="all">Todos os períodos</option>
            {availablePeriods.map((p) => (
              <option key={p} value={p}>
                {getPeriodLabel(p)}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filtrar por categoria"
            className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2 text-[13px] text-on-surface focus:border-primary focus:outline-none cursor-pointer"
          >
            <option value="all">Todas as categorias</option>
            {uniqueCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            aria-label="Filtrar por conta"
            className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2 text-[13px] text-on-surface focus:border-primary focus:outline-none cursor-pointer"
          >
            <option value="all">Todas as contas</option>
            {state.accounts.map((acc) => (
              <option key={acc.id} value={acc.name}>
                {acc.name}
              </option>
            ))}
          </select>

          <div className="relative flex items-center">
            <ArrowDownUp
              className="w-4 h-4 text-on-surface-muted absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Ordenar transações"
              className="w-full rounded-xl bg-surface border border-outline-strong pl-9 pr-3 py-2 text-[13px] text-on-surface focus:border-primary focus:outline-none cursor-pointer"
            >
              <option value="date_desc">Mais recentes</option>
              <option value="date_asc">Mais antigas</option>
              <option value="amount_desc">Maior valor</option>
              <option value="amount_asc">Menor valor</option>
            </select>
          </div>
        </div>

        {/* Table */}
        {filteredTransactions.length === 0 ? (
          <div className="py-12 text-center flex flex-col items-center gap-3">
            <p className="text-[14px] text-on-surface-muted">
              Nenhuma transação encontrada com os filtros atuais.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setTypeFilter('all');
                setCategoryFilter('all');
                setAccountFilter('all');
                setPeriodFilter('all');
              }}
              className="px-4 py-2 rounded-xl bg-surface-elevated border border-outline-strong text-[13px] font-medium text-on-surface hover:border-primary transition-colors cursor-pointer"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full text-left border-collapse min-w-[740px]">
              <thead>
                <tr className="border-b border-outline text-on-surface-muted">
                  <th scope="col" className="py-3 pr-4 font-label text-[12px] font-medium">
                    Descrição
                  </th>
                  <th scope="col" className="py-3 px-3 font-label text-[12px] font-medium">
                    Categoria
                  </th>
                  <th scope="col" className="py-3 px-3 font-label text-[12px] font-medium">
                    Conta
                  </th>
                  <th scope="col" className="py-3 px-3 font-label text-[12px] font-medium">
                    Pagamento
                  </th>
                  <th scope="col" className="py-3 px-3 font-label text-[12px] font-medium">
                    Data
                  </th>
                  <th scope="col" className="py-3 px-3 font-label text-[12px] font-medium">
                    Status
                  </th>
                  <th scope="col" className="py-3 px-3 font-label text-[12px] font-medium text-right">
                    Valor
                  </th>
                  <th scope="col" className="py-3 pl-3 font-label text-[12px] font-medium text-right">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {filteredTransactions.map((tx) => {
                  const isIncome = tx.type === 'receita';
                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-surface-elevated/60 transition-colors"
                    >
                      <td className="py-3 pr-4">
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
                          <div className="min-w-0">
                            <p className="font-label text-[14px] font-medium text-on-surface truncate max-w-[260px]">
                              {tx.description}
                            </p>
                            {tx.notes && (
                              <p className="font-body text-[12px] text-on-surface-subtle truncate max-w-[260px]">
                                {tx.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[13px] text-on-surface-muted whitespace-nowrap">
                        {tx.category}
                      </td>
                      <td className="py-3 px-3 text-[13px] text-on-surface-muted whitespace-nowrap">
                        {tx.account}
                      </td>
                      <td className="py-3 px-3 text-[13px] text-on-surface-muted whitespace-nowrap">
                        {tx.paymentMethod ? PAYMENT_METHOD_LABELS[tx.paymentMethod] : '—'}
                      </td>
                      <td className="py-3 px-3 text-[13px] text-on-surface-muted tabular-nums whitespace-nowrap">
                        {formatDateBR(tx.date)}
                      </td>
                      <td className="py-3 px-3 text-[13px] whitespace-nowrap">
                        <span className={tx.status === 'pago' ? 'text-primary' : 'text-warning'}>
                          {tx.status === 'pago' ? 'Pago' : 'Pendente'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <span
                          className={`font-label text-[14px] font-medium tabular-nums ${
                            isIncome ? 'text-primary' : 'text-error'
                          }`}
                        >
                          {formatSignedCurrency(tx.amount, tx.type, currency, hide)}
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditTxModal(tx)}
                            aria-label={`Editar ${tx.description}`}
                            className="p-2 rounded-lg text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteTransaction(tx.id)}
                            aria-label={`Excluir ${tx.description}`}
                            className="p-2 rounded-lg text-on-surface-muted hover:text-error hover:bg-error-container/50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
