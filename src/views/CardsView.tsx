import { CreditCard as CardIcon, Plus, RefreshCw, Link2, Trash2, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import type { CreditCard } from '../types/finance';
import { formatCurrency, formatPercent } from '../utils/format';
import { openPluggyWidget, pluggyRequest, syncPluggyItem, type BankConnection } from '../lib/pluggy';

export function CardsView() {
  const { state, addCard, deleteCard, payCardInvoice, reloadBankData, isSupabaseConnected, isDemo, isAuthenticated } = useFinance();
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
  const [payAccount, setPayAccount] = useState(state.accounts[0]?.name ?? '');
  const [connections, setConnections] = useState<BankConnection[]>([]);
  const [bankBusy, setBankBusy] = useState(false);
  const [bankMessage, setBankMessage] = useState('');

  useEffect(() => {
    if (!isSupabaseConnected || isDemo || !isAuthenticated) return;
    let active = true;
    void pluggyRequest<{ connections: BankConnection[] }>('list')
      .then(async (result) => {
        if (!active) return;
        setConnections(result.connections);
        let changed = false;
        for (const connection of result.connections) {
          if (!active) return;
          if (connection.synced_at && Date.now() - Date.parse(connection.synced_at) < 60 * 60 * 1000) continue;
          try {
            const synced = await pluggyRequest<{ status: string }>('sync', connection.item_id);
            if (synced.status === 'UPDATED') changed = true;
          } catch { /* Manual synchronization remains available. */ }
        }
        if (active && changed) await reloadBankData();
      })
      .catch(() => { /* Setup errors are shown when connecting. */ });
    return () => { active = false; };
  }, [isSupabaseConnected, isDemo, isAuthenticated, reloadBankData]);

  const synchronize = async (itemId: string, refresh = false) => {
    setBankBusy(true);
    setBankMessage('Sincronizando dados do banco...');
    try {
      const result = await syncPluggyItem(itemId, refresh);
      await reloadBankData();
      const list = await pluggyRequest<{ connections: BankConnection[] }>('list');
      setConnections(list.connections);
      setBankMessage(result.warning ?? (result.cards ? 'Cartões e compras sincronizados.' : 'O banco não disponibilizou cartões de crédito nesta conexão.'));
    } catch (error) {
      setBankMessage(error instanceof Error ? error.message : 'Falha ao sincronizar.');
    } finally {
      setBankBusy(false);
    }
  };

  const connectBank = async (itemId?: string) => {
    if (!isSupabaseConnected || isDemo) {
      setBankMessage('Entre com uma conta Supabase configurada para conectar seu banco.');
      return;
    }
    setBankBusy(true);
    setBankMessage('');
    try {
      await openPluggyWidget((id) => {
        setConnections((prev) => prev.some((c) => c.item_id === id) ? prev :
          [...prev, { item_id: id, institution: 'Banco conectado', synced_at: null }]);
        void synchronize(id);
      }, (message) => { setBankMessage(message); setBankBusy(false); }, itemId);
    } catch (error) {
      setBankMessage(error instanceof Error ? error.message : 'Não foi possível conectar.');
    } finally {
      setBankBusy(false);
    }
  };

  const disconnectBank = async (itemId: string) => {
    const personal = connections.some((connection) => connection.item_id === itemId && connection.source === 'passport');
    if (!window.confirm(personal
      ? 'Remover a conexão do FinTrack? O histórico será mantido. Gerencie o consentimento no Passport.'
      : 'Desconectar este banco? O consentimento será encerrado e o histórico importado continuará no FinTrack.')) return;
    setBankBusy(true);
    try {
      await pluggyRequest('disconnect', itemId);
      setConnections((prev) => prev.filter((connection) => connection.item_id !== itemId));
      setBankMessage(personal ? 'Conexão removida do FinTrack. O histórico foi mantido.' : 'Banco desconectado. O histórico importado foi mantido.');
    } catch (error) {
      setBankMessage(error instanceof Error ? error.message : 'Não foi possível desconectar.');
    } finally {
      setBankBusy(false);
    }
  };

  const importPassport = async () => {
    if (!isSupabaseConnected || isDemo) {
      setBankMessage('Entre com sua conta Supabase para importar do Passport.');
      return;
    }
    setBankBusy(true);
    setBankMessage('Importando a conexão do Passport...');
    try {
      const result = await pluggyRequest<{ status: string; cards?: number; warning?: string }>('passport');
      if (result.status !== 'UPDATED') {
        setBankMessage('O Passport ainda está atualizando a conexão. Tente novamente mais tarde.');
        return;
      }
      await reloadBankData();
      const list = await pluggyRequest<{ connections: BankConnection[] }>('list');
      setConnections(list.connections);
      setBankMessage(result.warning ?? (result.cards ? 'Cartões do Passport importados.' : 'O Passport não retornou cartões nesta conexão.'));
    } catch (error) {
      setBankMessage(error instanceof Error ? error.message : 'Não foi possível importar do Passport.');
      try { await reloadBankData(); } catch { /* Preserve the original import error. */ }
    } finally {
      setBankBusy(false);
    }
  };

  const totalLimit = state.cards.reduce((s, c) => s + c.limit, 0);
  const totalUsed = state.cards.reduce((s, c) => s + (c.externalAccountId ? c.reportedInvoice ?? 0 : c.usedAmount), 0);
  const missingInvoice = state.cards.some((c) => c.externalAccountId && c.reportedInvoice == null);
  const missingAvailable = state.cards.some((c) => c.externalAccountId && c.reportedAvailable == null);
  const missingLimit = state.cards.some((c) => c.externalAccountId && c.reportedLimit == null);
  const totalAvailable = state.cards.reduce((sum, card) => sum + (card.externalAccountId
    ? card.reportedAvailable ?? 0 : Math.max(0, card.limit - card.usedAmount)), 0);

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

        <div className="flex flex-wrap gap-2">
        <button type="button" disabled={bankBusy} onClick={() => void connectBank()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-outline-strong bg-surface-card text-on-surface disabled:opacity-50">
          <Link2 className="w-4 h-4" /> Conectar banco
        </button>
        <button type="button" disabled={bankBusy} onClick={() => void importPassport()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-outline-strong bg-surface-card text-on-surface disabled:opacity-50">
          Importar do Passport
        </button>
        <button
          type="button"
          onClick={() => setIsNewOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover font-label text-[14px] font-medium transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Novo cartão
        </button>
        </div>
      </section>

      {bankMessage && <p role="status" className="rounded-xl border border-outline-strong bg-surface-card p-3 text-[14px] text-on-surface">{bankMessage}</p>}
      {connections.length > 0 && (
        <section className="flex flex-col gap-2 rounded-2xl border border-outline bg-surface-card p-4">
          <h3 className="font-semibold text-on-surface">Bancos conectados</h3>
          {connections.map((connection) => (
            <div key={connection.item_id} className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[14px] text-on-surface-muted">{connection.institution}</span>
              <div className="flex gap-2">
                {connection.source !== 'passport' && <button disabled={bankBusy} onClick={() => void connectBank(connection.item_id)}
                  className="px-3 py-2 text-[13px] text-primary disabled:opacity-50">Reautorizar</button>}
                {connection.source === 'passport' && <a href="https://passport.pluggy.ai/" target="_blank" rel="noreferrer"
                  className="px-3 py-2 text-[13px] text-primary">Gerenciar no Passport</a>}
                <button disabled={bankBusy} onClick={() => void synchronize(connection.item_id, connection.source !== 'passport')}
                  className="inline-flex items-center gap-1 px-3 py-2 text-[13px] text-primary disabled:opacity-50">
                  <RefreshCw className="w-4 h-4" /> Sincronizar
                </button>
                <button disabled={bankBusy} onClick={() => void disconnectBank(connection.item_id)}
                  className="px-3 py-2 text-[13px] text-error disabled:opacity-50">{connection.source === 'passport' ? 'Remover do FinTrack' : 'Desconectar'}</button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Limit Summary Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <article className="bg-surface-card border border-outline rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-label text-[13px] text-on-surface-muted">Faturas informadas</span>
          <span className="font-headline text-[20px] font-semibold text-error tabular-nums">
            {formatCurrency(totalUsed, currency, hide)}
          </span>
          {missingInvoice && <span className="text-[12px] text-on-surface-muted">Total parcial</span>}
        </article>
        <article className="bg-surface-card border border-outline rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-label text-[13px] text-on-surface-muted">Limite disponível</span>
          <span className="font-headline text-[20px] font-semibold text-primary tabular-nums">
            {formatCurrency(totalAvailable, currency, hide)}
          </span>
          {missingAvailable && <span className="text-[12px] text-on-surface-muted">Total parcial</span>}
        </article>
        <article className="bg-surface-card border border-outline rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-label text-[13px] text-on-surface-muted">Limite total</span>
          <span className="font-headline text-[20px] font-semibold text-on-surface tabular-nums">
            {formatCurrency(totalLimit, currency, hide)}
          </span>
          {missingLimit && <span className="text-[12px] text-on-surface-muted">Total parcial</span>}
        </article>
      </section>

      {/* Cards Grid */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {state.cards.map((card) => {
          const usedPct = card.limit > 0 ? Math.min(100, Math.max(0,
            card.externalAccountId && card.reportedAvailable != null
              ? ((card.limit - card.reportedAvailable) / card.limit) * 100
              : (card.usedAmount / card.limit) * 100)) : 0;
          const available = card.externalAccountId ? card.reportedAvailable : Math.max(0, card.limit - card.usedAmount);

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
                    •••• •••• •••• {card.last4 === '0000' ? '••••' : card.last4}
                  </p>
                  <span className="text-[13px] font-semibold text-white/85">{card.brand}</span>
                </div>
              </div>

              {/* Limit Bar & Info */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-on-surface-muted">Limite utilizado</span>
                  <span className="font-semibold text-on-surface tabular-nums">
                    {card.externalAccountId && (card.reportedLimit == null || card.reportedAvailable == null)
                      ? 'Indisponível' : formatPercent(usedPct)}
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
                    {card.externalAccountId ? 'Última fatura informada' : 'Fatura'}: <strong className="text-on-surface">{card.externalAccountId
                      ? card.reportedInvoice == null ? 'Indisponível' : formatCurrency(card.reportedInvoice, currency, hide)
                      : formatCurrency(card.usedAmount, currency, hide)}</strong>
                  </span>
                  <span className="text-on-surface-muted">
                    Disponível: <strong className="text-primary">{available == null ? 'Indisponível' : formatCurrency(available, currency, hide)}</strong>
                  </span>
                </div>
                {card.externalAccountId && <p className="text-[12px] text-on-surface-muted">
                  Limite total: {card.reportedLimit == null ? 'Indisponível' : formatCurrency(card.reportedLimit, currency, hide)}
                </p>}
                {card.externalAccountId && <p className="text-[12px] text-on-surface-muted">
                  Saldo informado pelo banco: {card.reportedBalance == null ? 'Indisponível' : formatCurrency(card.reportedBalance, currency, hide)}
                  {card.reportedBillDueDate && ` · Fatura vence em ${card.reportedBillDueDate}`}
                </p>}
                {card.externalAccountId && card.syncedAt && <p className="text-[12px] text-on-surface-muted">
                  Sincronizado em {new Date(card.syncedAt).toLocaleString('pt-BR')}
                </p>}
              </div>

              {card.externalAccountId && (
                <details open className="border-t border-outline pt-3">
                  <summary className="cursor-pointer text-[14px] font-semibold text-primary">Compras importadas</summary>
                  <div className="mt-3 flex flex-col gap-2">
                    {state.transactions.filter((tx) => tx.cardId === card.id && tx.externalId)
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .map((tx) => (
                        <div key={tx.id} className="flex justify-between gap-3 text-[13px] text-on-surface">
                          <span>{tx.description} · {tx.date}</span>
                          <span className="tabular-nums">{tx.type === 'receita' ? '+' : ''}{formatCurrency(tx.amount, currency, hide)}</span>
                        </div>
                      ))}
                    {!state.transactions.some((tx) => tx.cardId === card.id && tx.externalId) &&
                      <p className="text-[13px] text-on-surface-muted">Nenhuma compra disponível.</p>}
                  </div>
                </details>
              )}

              {/* Meta & Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-outline">
                <p className="text-[13px] text-on-surface-muted tabular-nums">
                  {card.externalAccountId
                    ? `${connections.some((c) => c.item_id === card.externalItemId) ? 'Conectado' : 'Importado'} · Vencimento: ${card.reportedDueDate ?? 'indisponível'}`
                    : `Fecha dia ${card.closingDay} · Vence dia ${card.dueDay}`}
                </p>

                <div className="flex items-center gap-2">
                  {!card.externalAccountId && <button
                    type="button"
                    onClick={() => deleteCard(card.id)}
                    aria-label={`Remover cartão ${card.name}`}
                    className="p-2 rounded-xl text-on-surface-muted hover:text-error hover:bg-error-container/50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>}
                  {!card.externalAccountId && <button
                    type="button"
                    disabled={card.usedAmount <= 0}
                    onClick={() => {
                      setPayingCard(card);
                      setPayAmount(card.usedAmount.toFixed(2));
                      setPayAccount(state.accounts[0]?.name ?? '');
                    }}
                    className="px-4 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 text-[13px] font-medium transition-colors cursor-pointer"
                  >
                    Pagar fatura
                  </button>}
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
