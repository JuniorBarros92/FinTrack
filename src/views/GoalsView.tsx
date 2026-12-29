import { Flag, Pencil, PiggyBank, Plus, Trash2, X } from 'lucide-react';
import React, { useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import type { Goal } from '../types/finance';
import { formatCurrency, formatDateBR, formatPercent } from '../utils/format';

export function GoalsView() {
  const { state, addGoal, updateGoal, deleteGoal, contributeToGoal } = useFinance();
  const currency = state.profile.currency;
  const hide = state.profile.hideBalances;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [deadline, setDeadline] = useState('2027-12-31');
  const [colorToken, setColorToken] = useState<Goal['colorToken']>('primary');
  const [description, setDescription] = useState('');

  const [depositGoal, setDepositGoal] = useState<Goal | null>(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [recordTx, setRecordTx] = useState(false);
  const [sourceAccount, setSourceAccount] = useState(state.accounts[0]?.name ?? 'Nubank Conta');

  const totalTarget = state.goals.reduce((s, g) => s + g.targetAmount, 0);
  const totalSaved = state.goals.reduce((s, g) => s + g.currentAmount, 0);
  const overallPct = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

  const openNew = () => {
    setEditing(null);
    setName('');
    setTargetAmount('');
    setCurrentAmount('0');
    setDeadline('2027-12-31');
    setColorToken('primary');
    setDescription('');
    setIsModalOpen(true);
  };

  const openEdit = (g: Goal) => {
    setEditing(g);
    setName(g.name);
    setTargetAmount(g.targetAmount.toFixed(2));
    setCurrentAmount(g.currentAmount.toFixed(2));
    setDeadline(g.deadline);
    setColorToken(g.colorToken);
    setDescription(g.description ?? '');
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseFloat(targetAmount.replace(',', '.'));
    const current = parseFloat(currentAmount.replace(',', '.')) || 0;
    if (!name.trim() || Number.isNaN(target) || target <= 0) return;
    if (editing) {
      updateGoal({
        ...editing,
        name: name.trim(),
        targetAmount: target,
        currentAmount: current,
        deadline,
        colorToken,
        description: description.trim() || undefined,
      });
    } else {
      addGoal({
        name: name.trim(),
        targetAmount: target,
        currentAmount: current,
        deadline,
        colorToken,
        description: description.trim() || undefined,
      });
    }
    setIsModalOpen(false);
  };

  const handleDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositGoal) return;
    const amt = parseFloat(depositAmount.replace(',', '.'));
    if (Number.isNaN(amt) || amt <= 0) return;
    contributeToGoal(depositGoal.id, amt, recordTx, sourceAccount);
    setDepositGoal(null);
    setDepositAmount('');
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-headline text-[24px] leading-8 font-semibold tracking-[-0.3px] text-on-surface">
            Metas financeiras
          </h2>
          <p className="font-body text-[14px] text-on-surface-muted">
            Organize seus objetivos de médio e longo prazo e acompanhe cada aporte.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover font-label text-[14px] font-medium transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Nova meta
        </button>
      </section>

      {/* Summary Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <article className="bg-surface-card border border-outline rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-label text-[13px] text-on-surface-muted">Total acumulado</span>
          <span className="font-headline text-[22px] font-semibold text-primary tabular-nums">
            {formatCurrency(totalSaved, currency, hide)}
          </span>
        </article>
        <article className="bg-surface-card border border-outline rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-label text-[13px] text-on-surface-muted">Total planejado</span>
          <span className="font-headline text-[22px] font-semibold text-on-surface tabular-nums">
            {formatCurrency(totalTarget, currency, hide)}
          </span>
        </article>
        <article className="bg-surface-card border border-outline rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-label text-[13px] text-on-surface-muted">Conclusão média</span>
          <span className="font-headline text-[22px] font-semibold text-info tabular-nums">
            {formatPercent(overallPct)}
          </span>
        </article>
      </section>

      {/* Goals Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
        {state.goals.map((goal) => {
          const pct = goal.targetAmount > 0 ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100) : 0;
          const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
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
            <article
              key={goal.id}
              className="bg-surface-card border border-outline rounded-2xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-surface-elevated flex items-center justify-center text-on-surface shrink-0">
                      <Flag className="w-[18px] h-[18px]" aria-hidden="true" />
                    </span>
                    <h3 className="font-title text-[16px] font-semibold text-on-surface truncate">
                      {goal.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(goal)}
                      aria-label={`Editar ${goal.name}`}
                      className="p-1.5 rounded-lg text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteGoal(goal.id)}
                      aria-label={`Excluir ${goal.name}`}
                      className="p-1.5 rounded-lg text-on-surface-muted hover:text-error hover:bg-error-container/50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {goal.description && (
                  <p className="font-body text-[13px] leading-5 text-on-surface-muted">
                    {goal.description}
                  </p>
                )}

                <p className="font-body text-[12px] text-on-surface-subtle">
                  Prazo: {formatDateBR(goal.deadline)}
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-[13px] tabular-nums">
                  <span className="text-on-surface font-medium">
                    {formatCurrency(goal.currentAmount, currency, hide)}
                  </span>
                  <span className={`font-semibold ${textColor}`}>{Math.round(pct)}%</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-surface-elevated overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[12px] text-on-surface-muted tabular-nums">
                  Meta: {formatCurrency(goal.targetAmount, currency, hide)} ·{' '}
                  {remaining === 0
                    ? 'Objetivo concluído!'
                    : `Faltam ${formatCurrency(remaining, currency, hide)}`}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setDepositGoal(goal);
                    setDepositAmount('');
                    setRecordTx(false);
                  }}
                  className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-surface-elevated border border-outline-strong hover:border-primary text-on-surface text-[14px] font-medium transition-colors cursor-pointer"
                >
                  <PiggyBank className="w-4 h-4" aria-hidden="true" />
                  Registrar aporte
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Add/Edit Goal Modal */}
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
                {editing ? 'Editar meta' : 'Nova meta financeira'}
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
                <span className="font-label text-[12px] text-on-surface-muted">Nome da meta</span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Entrada do apartamento"
                  className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] text-on-surface-muted">Valor alvo (R$)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] text-on-surface-muted">Valor atual (R$)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={currentAmount}
                    onChange={(e) => setCurrentAmount(e.target.value)}
                    className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] text-on-surface-muted">Prazo</span>
                  <input
                    type="date"
                    required
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] text-on-surface-muted">Cor da barra</span>
                  <select
                    value={colorToken}
                    onChange={(e) => setColorToken(e.target.value as Goal['colorToken'])}
                    className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none cursor-pointer"
                  >
                    <option value="primary">Verde esmeralda</option>
                    <option value="info">Azul</option>
                    <option value="warning">Âmbar</option>
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] text-on-surface-muted">Descrição</span>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Opcional"
                  className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2 text-[14px] text-on-surface focus:border-primary focus:outline-none resize-none"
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
                  Salvar meta
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* Deposit Modal */}
      {depositGoal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface/80 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDepositGoal(null);
          }}
        >
          <div className="w-full max-w-md bg-surface-card border border-outline-strong rounded-2xl p-6 flex flex-col gap-5 shadow-2xl">
            <header className="flex items-center justify-between">
              <h3 className="font-headline text-[20px] font-semibold text-on-surface">
                Registrar aporte
              </h3>
              <button
                type="button"
                onClick={() => setDepositGoal(null)}
                aria-label="Fechar"
                className="p-2 rounded-lg text-on-surface-muted hover:bg-surface-elevated cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            <p className="text-[14px] text-on-surface-muted">
              Meta: <strong className="text-on-surface">{depositGoal.name}</strong>
            </p>

            <form onSubmit={handleDeposit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] text-on-surface-muted">Valor do aporte (R$)</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  autoFocus
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  placeholder="500,00"
                  className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface tabular-nums focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={recordTx}
                  onChange={(e) => setRecordTx(e.target.checked)}
                  className="w-4 h-4 rounded accent-primary"
                />
                <span className="text-[13px] text-on-surface">
                  Registrar também como transação de saída
                </span>
              </label>

              {recordTx && (
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] text-on-surface-muted">Conta de origem</span>
                  <select
                    value={sourceAccount}
                    onChange={(e) => setSourceAccount(e.target.value)}
                    className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none cursor-pointer"
                  >
                    {state.accounts.map((acc) => (
                      <option key={acc.id} value={acc.name}>
                        {acc.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <footer className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDepositGoal(null)}
                  className="px-4 py-2.5 rounded-xl bg-surface-elevated border border-outline-strong text-[14px] font-medium text-on-surface cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover text-[14px] font-medium cursor-pointer"
                >
                  Confirmar aporte
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
