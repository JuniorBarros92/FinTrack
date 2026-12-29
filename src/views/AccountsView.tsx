import { ArrowLeftRight, Landmark, Pencil, Plus, Trash2, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { localDateString } from '../utils/format';
import { useFinance } from '../context/FinanceContext';
import type { Account } from '../types/finance';
import { formatCurrency } from '../utils/format';

const ACCOUNT_TYPES: Record<Account['type'], string> = {
  corrente: 'Conta corrente',
  poupanca: 'Poupança',
  investimento: 'Investimentos',
  carteira: 'Carteira / Crédito',
};

const COLOR_PRESETS = ['#10B981', '#820AD1', '#F59E0B', '#4D8EFF', '#FF5451', '#06B6D4'];

export function AccountsView() {
  const {
    state,
    getAccountBalance,
    addAccount,
    updateAccount,
    deleteAccount,
    transferBetweenAccounts,
  } = useFinance();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [name, setName] = useState('');
  const [institution, setInstitution] = useState('');
  const [type, setType] = useState<Account['type']>('corrente');
  const [initialBalance, setInitialBalance] = useState('0');
  const [accountNumber, setAccountNumber] = useState('');
  const [color, setColor] = useState('#10B981');

  // Transfer modal
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [fromAcc, setFromAcc] = useState(state.accounts[0]?.name ?? '');
  const [toAcc, setToAcc] = useState(state.accounts[1]?.name ?? '');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferDate, setTransferDate] = useState(localDateString());
  const [transferNotes, setTransferNotes] = useState('');

  const currency = state.profile.currency;
  const hide = state.profile.hideBalances;

  const accountBalances = useMemo(
    () =>
      state.accounts.map((acc) => ({
        account: acc,
        balance: getAccountBalance(acc.name),
        txCount: state.transactions.filter((t) => t.account === acc.name).length,
      })),
    [state.accounts, state.transactions, getAccountBalance]
  );

  const totalNetWorth = useMemo(
    () => accountBalances.reduce((sum, item) => sum + item.balance, 0),
    [accountBalances]
  );

  const openNew = () => {
    setEditing(null);
    setName('');
    setInstitution('');
    setType('corrente');
    setInitialBalance('0');
    setAccountNumber('');
    setColor('#10B981');
    setIsModalOpen(true);
  };

  const openEdit = (acc: Account) => {
    setEditing(acc);
    setName(acc.name);
    setInstitution(acc.institution);
    setType(acc.type);
    setInitialBalance(acc.initialBalance.toFixed(2));
    setAccountNumber(acc.accountNumber);
    setColor(acc.color);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(initialBalance.replace(',', '.')) || 0;
    if (!name.trim()) return;
    if (editing) {
      updateAccount({
        ...editing,
        name: name.trim(),
        institution: institution.trim() || 'Instituição',
        type,
        initialBalance: numeric,
        accountNumber: accountNumber.trim() || '0001',
        color,
      });
    } else {
      addAccount({
        name: name.trim(),
        institution: institution.trim() || 'Instituição',
        type,
        initialBalance: numeric,
        accountNumber: accountNumber.trim() || '0001',
        color,
      });
    }
    setIsModalOpen(false);
  };

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(transferAmount.replace(',', '.'));
    if (!fromAcc || !toAcc || fromAcc === toAcc || Number.isNaN(amt) || amt <= 0) return;
    transferBetweenAccounts(fromAcc, toAcc, amt, transferDate, transferNotes.trim() || undefined);
    setTransferAmount('');
    setTransferNotes('');
    setIsTransferOpen(false);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-headline text-[24px] leading-8 font-semibold tracking-[-0.3px] text-on-surface">
            Contas e carteiras
          </h2>
          <p className="font-body text-[14px] text-on-surface-muted">
            Saldo consolidado entre bancos, corretoras e carteiras vinculadas.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {state.accounts.length >= 2 && (
            <button
              type="button"
              onClick={() => {
                setTransferDate(localDateString());
                setFromAcc(state.accounts[0].name);
                setToAcc(state.accounts[1].name);
                setIsTransferOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-card border border-outline-strong text-on-surface hover:bg-surface-elevated font-label text-[14px] font-medium transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
              Transferir
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover font-label text-[14px] font-medium transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Nova conta
          </button>
        </div>
      </section>

      {/* Consolidated Net Worth Card */}
      <section className="bg-surface-card border border-outline rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="font-label text-[13px] font-medium text-on-surface-muted">
            Patrimônio consolidado em contas
          </span>
          <span className="font-headline text-[28px] leading-9 font-bold tracking-[-0.5px] text-on-surface tabular-nums">
            {formatCurrency(totalNetWorth, currency, hide)}
          </span>
        </div>
        <span className="font-body text-[14px] text-on-surface-muted tabular-nums">
          {state.accounts.length} contas ativas · {state.transactions.length} movimentações
        </span>
      </section>

      {/* Accounts Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        {accountBalances.map(({ account, balance, txCount }) => (
          <article
            key={account.id}
            className="bg-surface-card border border-outline rounded-2xl p-6 flex flex-col justify-between gap-6 hover:border-outline-strong transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: account.color }}
                >
                  <Landmark className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-title text-[16px] font-semibold text-on-surface truncate">
                    {account.name}
                  </h3>
                  <p className="font-body text-[13px] text-on-surface-muted truncate">
                    {account.institution} · {ACCOUNT_TYPES[account.type]}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(account)}
                  aria-label={`Editar ${account.name}`}
                  className="p-2 rounded-lg text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated transition-colors cursor-pointer"
                >
                  <Pencil className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteAccount(account.id)}
                  aria-label={`Excluir ${account.name}`}
                  className="p-2 rounded-lg text-on-surface-muted hover:text-error hover:bg-error-container/50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex items-end justify-between gap-4 pt-4 border-t border-outline">
              <div>
                <p className="font-label text-[12px] text-on-surface-subtle">Saldo atual</p>
                <p
                  className={`font-headline text-[22px] font-semibold tabular-nums ${
                    balance >= 0 ? 'text-on-surface' : 'text-error'
                  }`}
                >
                  {formatCurrency(balance, currency, hide)}
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-[12px] text-on-surface-muted">
                  {account.accountNumber}
                </p>
                <p className="font-body text-[12px] text-on-surface-subtle tabular-nums">
                  {txCount} lançamentos
                </p>
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Account Modal */}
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
                {editing ? 'Editar conta' : 'Nova conta'}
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
                <span className="font-label text-[12px] text-on-surface-muted">Nome da conta</span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Banco Inter"
                  className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] text-on-surface-muted">Instituição</span>
                  <input
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="Ex.: Inter"
                    className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] text-on-surface-muted">Tipo</span>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as Account['type'])}
                    className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none cursor-pointer"
                  >
                    <option value="corrente">Conta corrente</option>
                    <option value="poupanca">Poupança</option>
                    <option value="investimento">Investimentos</option>
                    <option value="carteira">Carteira</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] text-on-surface-muted">Saldo inicial (R$)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={initialBalance}
                    onChange={(e) => setInitialBalance(e.target.value)}
                    className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] text-on-surface-muted">Agência / Conta</span>
                  <input
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="0001 • 12345-6"
                    className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none"
                  />
                </label>
              </div>

              <div className="flex flex-col gap-2">
                <span className="font-label text-[12px] text-on-surface-muted">Cor de identificação</span>
                <div className="flex items-center gap-2">
                  {COLOR_PRESETS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      aria-label={`Selecionar cor ${c}`}
                      className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                        color === c ? 'ring-2 ring-on-surface ring-offset-2 ring-offset-surface-card scale-110' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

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
                  Salvar conta
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* Transfer Modal */}
      {isTransferOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface/80 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsTransferOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-surface-card border border-outline-strong rounded-2xl p-6 flex flex-col gap-5 shadow-2xl">
            <header className="flex items-center justify-between">
              <h3 className="font-headline text-[20px] font-semibold text-on-surface">
                Transferir entre contas
              </h3>
              <button
                type="button"
                onClick={() => setIsTransferOpen(false)}
                aria-label="Fechar"
                className="p-2 rounded-lg text-on-surface-muted hover:bg-surface-elevated cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            <form onSubmit={handleTransfer} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] text-on-surface-muted">Conta de origem</span>
                <select
                  value={fromAcc}
                  onChange={(e) => setFromAcc(e.target.value)}
                  className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none cursor-pointer"
                >
                  {state.accounts.map((acc) => (
                    <option key={acc.id} value={acc.name}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] text-on-surface-muted">Conta de destino</span>
                <select
                  value={toAcc}
                  onChange={(e) => setToAcc(e.target.value)}
                  className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none cursor-pointer"
                >
                  {state.accounts.map((acc) => (
                    <option key={acc.id} value={acc.name}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] text-on-surface-muted">Valor (R$)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={transferAmount}
                    onChange={(e) => setTransferAmount(e.target.value)}
                    placeholder="0,00"
                    className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] text-on-surface-muted">Data</span>
                  <input
                    type="date"
                    required
                    value={transferDate}
                    onChange={(e) => setTransferDate(e.target.value)}
                    className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] text-on-surface-muted">Observação</span>
                <input
                  value={transferNotes}
                  onChange={(e) => setTransferNotes(e.target.value)}
                  placeholder="Opcional"
                  className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none"
                />
              </label>

              <footer className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTransferOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-surface-elevated border border-outline-strong text-[14px] font-medium text-on-surface cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={fromAcc === toAcc}
                  className="px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 text-[14px] font-medium cursor-pointer"
                >
                  Confirmar
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
