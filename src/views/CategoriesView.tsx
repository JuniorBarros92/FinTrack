import { Pencil, Plus, Trash2, X } from 'lucide-react';
import React, { useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import type { Category, IconKey, TransactionType } from '../types/finance';
import { formatCurrency, getPeriodLabel } from '../utils/format';
import { CategoryIcon, ICON_OPTIONS } from '../utils/icons';

const COLOR_OPTIONS = [
  '#10B981',
  '#4D8EFF',
  '#F59E0B',
  '#FF5451',
  '#A5ABBF',
  '#8B5CF6',
  '#06B6D4',
  '#EC4899',
];

export function CategoriesView() {
  const { state, selectedPeriod, addCategory, updateCategory, deleteCategory } = useFinance();
  const [tab, setTab] = useState<TransactionType>('despesa');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<TransactionType>('despesa');
  const [color, setColor] = useState('#10B981');
  const [icon, setIcon] = useState<IconKey>('home');

  const currency = state.profile.currency;
  const hide = state.profile.hideBalances;

  const visibleCategories = state.categories.filter((c) => c.type === tab);

  const openNew = () => {
    setEditing(null);
    setName('');
    setType(tab);
    setColor('#10B981');
    setIcon(tab === 'receita' ? 'payments' : 'receipt');
    setIsModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setType(cat.type);
    setColor(cat.color);
    setIcon(cat.icon);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editing) {
      updateCategory({ ...editing, name: name.trim(), type, color, icon });
    } else {
      addCategory({ name: name.trim(), type, color, icon });
    }
    setIsModalOpen(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-headline text-[24px] leading-8 font-semibold tracking-[-0.3px] text-on-surface">
            Categorias
          </h2>
          <p className="font-body text-[14px] text-on-surface-muted">
            Personalize a organização de receitas e despesas ({getPeriodLabel(selectedPeriod)}).
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover font-label text-[14px] font-medium transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Nova categoria
        </button>
      </section>

      {/* Tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-surface-card border border-outline rounded-xl self-start">
        <button
          type="button"
          onClick={() => setTab('despesa')}
          className={`px-4 py-2 rounded-lg text-[14px] font-medium transition-colors cursor-pointer ${
            tab === 'despesa'
              ? 'bg-primary text-on-primary'
              : 'text-on-surface-muted hover:text-on-surface'
          }`}
        >
          Despesas ({state.categories.filter((c) => c.type === 'despesa').length})
        </button>
        <button
          type="button"
          onClick={() => setTab('receita')}
          className={`px-4 py-2 rounded-lg text-[14px] font-medium transition-colors cursor-pointer ${
            tab === 'receita'
              ? 'bg-primary text-on-primary'
              : 'text-on-surface-muted hover:text-on-surface'
          }`}
        >
          Receitas ({state.categories.filter((c) => c.type === 'receita').length})
        </button>
      </div>

      {/* Category Cards Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleCategories.map((cat) => {
          const periodTxs = state.transactions.filter(
            (t) => t.category === cat.name && t.date.slice(0, 7) === selectedPeriod
          );
          const total = periodTxs.reduce((sum, t) => sum + t.amount, 0);

          return (
            <article
              key={cat.id}
              className="bg-surface-card border border-outline rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-outline-strong transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: cat.color }}
                  >
                    <CategoryIcon icon={cat.icon} className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-title text-[16px] font-semibold text-on-surface truncate">
                      {cat.name}
                    </h3>
                    <p className="font-body text-[12px] text-on-surface-muted">
                      {periodTxs.length} lançamento{periodTxs.length === 1 ? '' : 's'} no mês
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    aria-label={`Editar ${cat.name}`}
                    className="p-2 rounded-lg text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated transition-colors cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCategory(cat.id)}
                    aria-label={`Excluir ${cat.name}`}
                    className="p-2 rounded-lg text-on-surface-muted hover:text-error hover:bg-error-container/50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-outline flex items-center justify-between">
                <span className="text-[12px] text-on-surface-subtle">Total no período</span>
                <span
                  className={`font-label text-[15px] font-semibold tabular-nums ${
                    cat.type === 'receita' ? 'text-primary' : 'text-on-surface'
                  }`}
                >
                  {formatCurrency(total, currency, hide)}
                </span>
              </div>
            </article>
          );
        })}
      </section>

      {/* Modal */}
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
                {editing ? 'Editar categoria' : 'Nova categoria'}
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
                <span className="font-label text-[12px] text-on-surface-muted">Nome</span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Educação"
                  className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] text-on-surface-muted">Tipo</span>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as TransactionType)}
                  className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none cursor-pointer"
                >
                  <option value="despesa">Despesa</option>
                  <option value="receita">Receita</option>
                </select>
              </label>

              <div className="flex flex-col gap-2">
                <span className="font-label text-[12px] text-on-surface-muted">Cor</span>
                <div className="flex items-center gap-2 flex-wrap">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      aria-label={`Cor ${c}`}
                      className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                        color === c ? 'ring-2 ring-on-surface ring-offset-2 ring-offset-surface-card scale-110' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="font-label text-[12px] text-on-surface-muted">Ícone</span>
                <div className="grid grid-cols-6 gap-2">
                  {ICON_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setIcon(opt.key)}
                      title={opt.label}
                      className={`h-10 rounded-xl flex items-center justify-center border transition-colors cursor-pointer ${
                        icon === opt.key
                          ? 'bg-primary-container border-primary text-on-primary-container'
                          : 'bg-surface border-outline text-on-surface-muted hover:text-on-surface'
                      }`}
                    >
                      <CategoryIcon icon={opt.key} className="w-[18px] h-[18px]" />
                    </button>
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
                  Salvar
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
