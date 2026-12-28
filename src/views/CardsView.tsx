import { CreditCard as CardIcon, Plus, Trash2, X } from 'lucide-react';
import React, { useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import type { CreditCard } from '../types/finance';
import { formatCurrency, formatPercent } from '../utils/format';

export function CardsView() {
  const { state, addCard, deleteCard, payCardInvoice } = useFinance();
  const currency = state.profile.currency;
  const hide = state.profile.hideBalances;

  const [isNewOpen, setIsNewOpen] = useState(false);
  const [name, setName] = useState('');
  const [issuer, setIssuer] = useState('');
  const [brand, setBrand] = useState<CreditCard['brand']>('Mastercard');
  const [last4, setLast4] = useState('');
  const [limit, setLimit] = useState('');
  const [closingDay, setClosingDay] = useState('25');
  const [dueDay, setDueDay] = useState('5');

  const [payingCard, setPayingCard] = useState<CreditCard | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payAccount, setPayAccount] = useState(state.accounts[0]?.name ?? 'Nubank Conta');

  const totalLimit = state.cards.reduce((s, c) => s + c.limit, 0);
  const totalUsed = state.cards.reduce((s, c) => s + c.usedAmount, 0);
  const totalAvailable = Math.max(0, totalLimit - totalUsed);

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    const numericLimit = parseFloat(limit.replace(',', '.')) || 0;
    if (!name.trim() || numericLimit <= 0) return;
    addCard({
      name: name.trim(),
      issuer: issuer.trim() || 'Banco',
      brand,
      last4: last4.replace(/\D/g, '').slice(-4).padStart(4, '0'),
      limit: numericLimit,
      usedAmount: 0,
      closingDay: Math.min(31, Math.max(1, parseInt(closingDay, 10) || 25)),
      dueDay: Math.min(31, Math.max(1, parseInt(dueDay, 10) || 5)),
      colorFrom: '#1E293B',
      colorTo: '#003824',
    });
    setName('');
    setIssuer('');
    setLast4('');
    setLimit('');
    setIsNewOpen(false);
  };

  const handlePaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingCard) return;
    const amt = parseFloat(payAmount.replace(',', '.'));
    if (Number.isNaN(amt) || amt <= 0) return;
    payCardInvoice(payingCard.id, payAccount, amt);
    setPayingCard(null);
    setPayAmount('');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-headline text-[24px] leading-8 font-semibold tracking-[-0.3px] text-on-surface">
            Cartões de crédito
          </h2>
          <p className="font-body text-[14px] text-on-surface-muted">
            Acompanhe limites, faturas em aberto e datas de fechamento.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsNewOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover font-label text-[14px] font-medium transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Novo cartão
        </button>
      </section>

      {/* Limit Summary Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <article className="bg-surface-card border border-outline rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-label text-[13px] text-on-surface-muted">Faturas abertas</span>
          <span className="font-headline text-[20px] font-semibold text-error tabular-nums">
            {formatCurrency(totalUsed, currency, hide)}
          </span>
        </article>
        <article className="bg-surface-card border border-outline rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-label text-[13px] text-on-surface-muted">Limite disponível</span>
          <span className="font-headline text-[20px] font-semibold text-primary tabular-nums">
            {formatCurrency(totalAvailable, currency, hide)}
          </span>
        </article>
        <article className="bg-surface-card border border-outline rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-label text-[13px] text-on-surface-muted">Limite total</span>
          <span className="font-headline text-[20px] font-semibold text-on-surface tabular-nums">
            {formatCurrency(totalLimit, currency, hide)}
          </span>
        </article>
      </section>

      {/* Cards Grid */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {state.cards.map((card) => {
          const usedPct = card.limit > 0 ? Math.min(100, (card.usedAmount / card.limit) * 100) : 0;
          const available = Math.max(0, card.limit - card.usedAmount);

          return (
            <article
              key={card.id}
              className="bg-surface-card border border-outline rounded-2xl p-6 flex flex-col gap-5"
            >
              {/* Stylized Physical Card Surface */}
              <div
                className="rounded-2xl p-6 text-white flex flex-col justify-between min-h-[180px] border border-white/10"
                style={{
                  background: `linear-gradient(135deg, ${card.colorFrom} 0%, ${card.colorTo} 100%)`,
                }}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[12px] text-white/70 font-medium">{card.issuer}</p>
                    <h3 className="text-[18px] font-semibold tracking-tight">{card.name}</h3>
                  </div>
                  <CardIcon className="w-6 h-6 text-white/80" aria-hidden="true" />
                </div>

                <div className="flex items-end justify-between">
                  <p className="font-mono text-[15px] tracking-[0.2em] text-white/90">
                    •••• •••• •••• {card.last4}
                  </p>
                  <span className="text-[13px] font-semibold text-white/85">{card.brand}</span>
                </div>
              </div>

              {/* Limit Bar & Info */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-on-surface-muted">Utilizado na fatura</span>
                  <span className="font-semibold text-on-surface tabular-nums">
                    {formatPercent(usedPct)}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-elevated overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      usedPct >= 85 ? 'bg-error' : usedPct >= 60 ? 'bg-warning' : 'bg-primary'
                    }`}
                    style={{ width: `${usedPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[13px] tabular-nums">
                  <span className="text-on-surface-muted">
                    Fatura: <strong className="text-on-surface">{formatCurrency(card.usedAmount, currency, hide)}</strong>
                  </span>
                  <span className="text-on-surface-muted">
                    Disponível: <strong className="text-primary">{formatCurrency(available, currency, hide)}</strong>
                  </span>
                </div>
              </div>

              {/* Meta & Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-outline">
                <p className="text-[13px] text-on-surface-muted tabular-nums">
                  Fecha dia {card.closingDay} · Vence dia {card.dueDay}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => deleteCard(card.id)}
                    aria-label={`Remover cartão ${card.name}`}
                    className="p-2 rounded-xl text-on-surface-muted hover:text-error hover:bg-error-container/50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={card.usedAmount <= 0}
                    onClick={() => {
                      setPayingCard(card);
                      setPayAmount(card.usedAmount.toFixed(2));
                      setPayAccount(state.accounts[0]?.name ?? 'Nubank Conta');
                    }}
                    className="px-4 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 text-[13px] font-medium transition-colors cursor-pointer"
                  >
                    Pagar fatura
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* New Card Modal */}
      {isNewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface/80 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsNewOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-surface-card border border-outline-strong rounded-2xl p-6 flex flex-col gap-5 shadow-2xl">
            <header className="flex items-center justify-between">
              <h3 className="font-headline text-[20px] font-semibold text-on-surface">
                Novo cartão
              </h3>
              <button
                type="button"
                onClick={() => setIsNewOpen(false)}
                aria-label="Fechar"
                className="p-2 rounded-lg text-on-surface-muted hover:bg-surface-elevated cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            <form onSubmit={handleAddCard} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] text-on-surface-muted">Nome do cartão</span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: XP Visa Infinite"
                  className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] text-on-surface-muted">Emissor</span>
                  <input
                    value={issuer}
                    onChange={(e) => setIssuer(e.target.value)}
                    placeholder="XP Inc."
                    className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] text-on-surface-muted">Bandeira</span>
                  <select
                    value={brand}
                    onChange={(e) => setBrand(e.target.value as CreditCard['brand'])}
                    className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none cursor-pointer"
                  >
                    <option value="Mastercard">Mastercard</option>
                    <option value="Visa">Visa</option>
                    <option value="Elo">Elo</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] text-on-surface-muted">Limite (R$)</span>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={limit}
                    onChange={(e) => setLimit(e.target.value)}
                    placeholder="10000"
                    className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] text-on-surface-muted">Últimos 4 dígitos</span>
                  <input
                    maxLength={4}
                    value={last4}
                    onChange={(e) => setLast4(e.target.value)}
                    placeholder="1234"
                    className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface font-mono focus:border-primary focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] text-on-surface-muted">Dia fechamento</span>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={closingDay}
                    onChange={(e) => setClosingDay(e.target.value)}
                    className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] text-on-surface-muted">Dia vencimento</span>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={dueDay}
                    onChange={(e) => setDueDay(e.target.value)}
                    className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
              </div>

              <footer className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNewOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-surface-elevated border border-outline-strong text-[14px] font-medium text-on-surface cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover text-[14px] font-medium cursor-pointer"
                >
                  Adicionar
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* Pay Invoice Modal */}
      {payingCard && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface/80 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPayingCard(null);
          }}
        >
          <div className="w-full max-w-md bg-surface-card border border-outline-strong rounded-2xl p-6 flex flex-col gap-5 shadow-2xl">
            <header className="flex items-center justify-between">
              <h3 className="font-headline text-[20px] font-semibold text-on-surface">
                Pagar fatura
              </h3>
              <button
                type="button"
                onClick={() => setPayingCard(null)}
                aria-label="Fechar"
                className="p-2 rounded-lg text-on-surface-muted hover:bg-surface-elevated cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            <p className="text-[14px] text-on-surface-muted">
              {payingCard.name} · Fatura atual:{' '}
              <strong className="text-on-surface tabular-nums">
                {formatCurrency(payingCard.usedAmount, currency, hide)}
              </strong>
            </p>

            <form onSubmit={handlePaySubmit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] text-on-surface-muted">Valor do pagamento (R$)</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface tabular-nums focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] text-on-surface-muted">Conta de pagamento</span>
                <select
                  value={payAccount}
                  onChange={(e) => setPayAccount(e.target.value)}
                  className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none cursor-pointer"
                >
                  {state.accounts.map((acc) => (
                    <option key={acc.id} value={acc.name}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </label>

              <footer className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayingCard(null)}
                  className="px-4 py-2.5 rounded-xl bg-surface-elevated border border-outline-strong text-[14px] font-medium text-on-surface cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover text-[14px] font-medium cursor-pointer"
                >
                  Confirmar pagamento
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
