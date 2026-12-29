import { Trash2, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import type { TransactionStatus, TransactionType } from '../types/finance';

export function TransactionModal() {
  const {
    state,
    isTxModalOpen,
    editingTx,
    txDefaults,
    closeTxModal,
    addTransaction,
    updateTransaction,
    deleteTransaction,
  } = useFinance();

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('despesa');
  const [category, setCategory] = useState('Alimentação');
  const [account, setAccount] = useState('Nubank Conta');
  const [date, setDate] = useState('2026-12-28');
  const [status, setStatus] = useState<TransactionStatus>('pago');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isTxModalOpen) return;
    if (editingTx) {
      setDescription(editingTx.description);
      setAmount(editingTx.amount.toFixed(2));
      setType(editingTx.type);
      setCategory(editingTx.category);
      setAccount(editingTx.account);
      setDate(editingTx.date);
      setStatus(editingTx.status);
      setNotes(editingTx.notes ?? '');
    } else {
      const nextType = txDefaults?.type ?? 'despesa';
      setDescription(txDefaults?.description ?? '');
      setAmount(txDefaults?.amount ? String(txDefaults.amount) : '');
      setType(nextType);
      const matchingCats = state.categories.filter((c) => c.type === nextType);
      setCategory(txDefaults?.category ?? matchingCats[0]?.name ?? 'Alimentação');
      setAccount(txDefaults?.account ?? state.accounts[0]?.name ?? 'Nubank Conta');
      setDate(txDefaults?.date ?? '2026-12-28');
      setStatus(txDefaults?.status ?? 'pago');
      setNotes(txDefaults?.notes ?? '');
    }
  }, [isTxModalOpen, editingTx, txDefaults, state.categories, state.accounts]);

  useEffect(() => {
    if (!isTxModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTxModal();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isTxModalOpen, closeTxModal]);

  if (!isTxModalOpen) return null;

  const availableCategories = state.categories.filter((c) => c.type === type);
  const categoryOptions = availableCategories.some((c) => c.name === category)
    ? availableCategories
    : [...availableCategories, ...(category ? [{ id: 'current', name: category, type, color: '#10B981', icon: 'receipt' as const }] : [])];

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const matching = state.categories.filter((c) => c.type === nextType);
    if (!matching.some((c) => c.name === category) && matching[0]) {
      setCategory(matching[0].name);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount.replace(',', '.'));
    if (!description.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) return;

    if (editingTx) {
      updateTransaction({
        ...editingTx,
        description: description.trim(),
        amount: numericAmount,
        type,
        category,
        account,
        date,
        status,
        notes: notes.trim() || undefined,
      });
    } else {
      addTransaction({
        description: description.trim(),
        amount: numericAmount,
        type,
        category,
        account,
        date,
        status,
        notes: notes.trim() || undefined,
      });
    }
    closeTxModal();
  };

  const handleDelete = () => {
    if (!editingTx) return;
    deleteTransaction(editingTx.id);
    closeTxModal();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface/80 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeTxModal();
      }}
    >
      <div className="w-full max-w-lg bg-surface-card border border-outline-strong rounded-2xl p-6 flex flex-col gap-6 shadow-2xl max-h-[92vh] overflow-y-auto">
        <header className="flex items-center justify-between gap-4">
          <h2 id="tx-modal-title" className="font-headline text-[20px] leading-7 font-semibold text-on-surface">
            {editingTx ? 'Editar transação' : 'Nova transação'}
          </h2>
          <button
            type="button"
            onClick={closeTxModal}
            aria-label="Fechar modal"
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-on-surface-muted hover:bg-surface-elevated hover:text-on-surface transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface-muted">Descrição</span>
            <input
              type="text"
              required
              autoFocus
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex.: Almoço executivo"
              className="w-full rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-medium text-on-surface-muted">Valor (R$)</span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
                className="w-full rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-medium text-on-surface-muted">Tipo</span>
              <select
                value={type}
                onChange={(e) => handleTypeChange(e.target.value as TransactionType)}
                className="w-full rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none cursor-pointer"
              >
                <option value="despesa">Despesa</option>
                <option value="receita">Receita</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-medium text-on-surface-muted">Categoria</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none cursor-pointer"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-medium text-on-surface-muted">Conta</span>
              <select
                value={account}
                onChange={(e) => setAccount(e.target.value)}
                className="w-full rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none cursor-pointer"
              >
                {state.accounts.map((acc) => (
                  <option key={acc.id} value={acc.name}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-medium text-on-surface-muted">Data</span>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-medium text-on-surface-muted">Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TransactionStatus)}
                className="w-full rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none cursor-pointer"
              >
                <option value="pago">Pago / Recebido</option>
                <option value="pendente">Pendente</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface-muted">Observações</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detalhes opcionais..."
              className="w-full rounded-xl bg-surface border border-outline-strong px-3.5 py-2 text-[14px] text-on-surface placeholder:text-on-surface-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none resize-none"
            />
          </label>

          <footer className="flex items-center justify-between gap-3 pt-2">
            {editingTx ? (
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-error hover:bg-error-container/60 font-label text-[14px] font-medium transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                Excluir
              </button>
            ) : (
              <div />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={closeTxModal}
                className="px-4 py-2.5 rounded-xl bg-surface-elevated text-on-surface-elevated border border-outline-strong hover:bg-surface font-label text-[14px] font-medium transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover font-label text-[14px] font-medium transition-colors cursor-pointer"
              >
                {editingTx ? 'Salvar alterações' : 'Salvar transação'}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}
