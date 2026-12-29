import { CalendarDays, Trash2, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { getCategoryOptions } from '../data/categoryDefaults';
import { PAYMENT_METHOD_LABELS, type PaymentMethod, type TransactionStatus, type TransactionType } from '../types/finance';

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
    addCategory,
    addAccount,
  } = useFinance();

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('despesa');
  const [category, setCategory] = useState('');
  const [account, setAccount] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState<TransactionStatus>('pago');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('');
  const [newAccountName, setNewAccountName] = useState('');
  const [creatingAccount, setCreatingAccount] = useState(false);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const openCalendar = () => {
    const input = dateInputRef.current;
    if (!input) return;
    try {
      if (input.showPicker) input.showPicker();
      else input.focus();
    } catch {
      input.focus();
    }
  };

  useEffect(() => {
    if (!isTxModalOpen) return;
    setCreatingAccount(false);
    setNewAccountName('');
    if (editingTx) {
      setDescription(editingTx.description);
      setAmount(editingTx.amount.toFixed(2));
      setType(editingTx.type);
      setCategory(editingTx.category);
      setAccount(editingTx.account);
      setDate(editingTx.date);
      setStatus(editingTx.status);
      setNotes(editingTx.notes ?? '');
      setPaymentMethod(editingTx.paymentMethod ?? '');
    } else {
      const nextType = txDefaults?.type ?? 'despesa';
      setDescription(txDefaults?.description ?? '');
      setAmount(txDefaults?.amount ? String(txDefaults.amount) : '');
      setType(nextType);
      setCategory(txDefaults?.category ?? '');
      setAccount(txDefaults?.account ?? state.accounts[0]?.name ?? '');
      const today = new Date();
      const localDate = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-');
      setDate(txDefaults?.date ?? localDate);
      setStatus(txDefaults?.status ?? 'pago');
      setNotes(txDefaults?.notes ?? '');
      setPaymentMethod(txDefaults?.paymentMethod ?? '');
    }
  }, [isTxModalOpen, editingTx, txDefaults]);

  useEffect(() => {
    if (!isTxModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTxModal();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isTxModalOpen, closeTxModal]);

  if (!isTxModalOpen) return null;

  const availableCategories = getCategoryOptions(type, state.categories);
  const categoryOptions = availableCategories.some((c) => c.name === category)
    ? availableCategories
    : [...availableCategories, ...(category ? [{ name: category, type, color: '#10B981', icon: 'receipt' as const }] : [])];

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    setCategory('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount.replace(',', '.'));
    if (!description.trim() || !category || !paymentMethod || Number.isNaN(numericAmount) || numericAmount <= 0) return;
    const selectedCategory = categoryOptions.find((option) => option.name === category);
    if (selectedCategory && !state.categories.some((option) => option.type === type && option.name === category)) {
      addCategory(selectedCategory);
    }

    if (editingTx) {
      updateTransaction({
        ...editingTx,
        icon: selectedCategory?.icon ?? editingTx.icon,
        description: description.trim(),
        amount: numericAmount,
        type,
        category,
        account: account || state.accounts[0]?.name || '',
        date,
        status,
        paymentMethod,
        notes: notes.trim() || undefined,
      });
    } else {
      addTransaction({
        description: description.trim(),
        amount: numericAmount,
        type,
        category,
        icon: selectedCategory?.icon,
        account: account || state.accounts[0]?.name || '',
        date,
        status,
        paymentMethod,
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
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none cursor-pointer"
              >
                <option value="">Selecione uma categoria</option>
                {categoryOptions.map((cat) => (
                  <option key={cat.name} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </label>

          </div>
          {creatingAccount && (
            <div className="flex items-end gap-2">
              <label className="flex flex-1 flex-col gap-1.5">
                <span className="text-[12px] text-on-surface-muted">Nome da conta</span>
                <input value={newAccountName} onChange={(e) => setNewAccountName(e.target.value)}
                  placeholder="Ex.: Carteira" className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-on-surface" />
              </label>
              <button type="button" disabled={!newAccountName.trim()} onClick={() => {
                const name = newAccountName.trim();
                if (!name) return;
                addAccount({ name, institution: 'Instituição', type: 'carteira', initialBalance: 0,
                  color: '#10B981', accountNumber: '0001' });
                setAccount(name);
                setCreatingAccount(false);
                setNewAccountName('');
              }} className="rounded-xl bg-primary px-4 py-2.5 text-on-primary disabled:opacity-50">
                Cadastrar
              </button>
            </div>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface-muted">Forma de pagamento</span>
            <select
              name="paymentMethod"
              required
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod | '')}
              className="w-full rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none cursor-pointer"
            >
              <option value="">Selecione a forma de pagamento</option>
              {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="tx-date" className="font-label text-[12px] font-medium text-on-surface-muted">Data</label>
              <span className="relative block">
                <input
                  id="tx-date"
                  ref={dateInputRef}
                  type="date"
                  required
                  value={date}
                  onClick={openCalendar}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-w-0 rounded-xl bg-surface border border-outline-strong pl-3.5 pr-11 py-2.5 text-[14px] text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none tabular-nums [&::-webkit-calendar-picker-indicator]:hidden"
                />
                <button
                  type="button"
                  onClick={openCalendar}
                  aria-label="Abrir calendário"
                  className="absolute right-1 top-1/2 -translate-y-1/2 p-2 rounded-lg text-on-surface-muted hover:text-primary focus-visible:outline-primary cursor-pointer"
                >
                  <CalendarDays className="w-5 h-5" aria-hidden="true" />
                </button>
              </span>
            </div>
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
