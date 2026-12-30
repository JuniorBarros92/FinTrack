import {
  BarChart3,
  Landmark,
  CreditCard,
  Flag,
  LayoutDashboard,
  LogOut,
  PieChart,
  ReceiptText,
  Settings,
  Tags,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import type { NavRoute } from '../types/finance';

interface NavItem {
  id: NavRoute;
  label: string;
  icon: typeof LayoutDashboard;
}

const PRIMARY_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Despesas', icon: TrendingDown },
  { id: 'transacoes', label: 'Transações', icon: ReceiptText },
  { id: 'ganhos', label: 'Ganhos', icon: TrendingUp },
];

const ORGANIZATION_NAV: NavItem[] = [
  { id: 'contas', label: 'Contas', icon: Landmark },
  { id: 'cartoes', label: 'Cartões', icon: CreditCard },
  { id: 'categorias', label: 'Categorias', icon: Tags },
  { id: 'orcamentos', label: 'Orçamentos', icon: PieChart },
  { id: 'metas', label: 'Metas financeiras', icon: Flag },
  { id: 'relatorios', label: 'Relatórios', icon: BarChart3 },
];

const NAV_GROUPS = [
  { title: 'Movimentações', items: PRIMARY_NAV },
  { title: 'Organização', items: ORGANIZATION_NAV },
];

export const ROUTE_TITLES: Record<NavRoute, string> = {
  dashboard: 'Despesas diárias',
  ganhos: 'Ganhos',
  transacoes: 'Transações',
  contas: 'Contas',
  cartoes: 'Cartões',
  categorias: 'Categorias',
  orcamentos: 'Orçamentos',
  metas: 'Metas financeiras',
  relatorios: 'Relatórios',
  configuracoes: 'Configurações',
};

export function Sidebar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { activeRoute, setActiveRoute, logout } = useFinance();

  const handleNavigate = (route: NavRoute) => {
    setActiveRoute(route);
    onClose();
  };

  return (
    <>
      {/* Mobile Sidebar Backdrop */}
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-surface/80 backdrop-blur-[2px] z-30 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Fixed Left Sidebar */}
      <aside
        aria-label="Menu lateral"
        className={`app-sidebar fixed inset-y-0 left-0 z-40 w-64 min-h-screen border-r border-outline flex flex-col justify-between transition-transform duration-200 ease-out lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col gap-6 p-6 overflow-y-auto">
          {/* Brand Logo */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => handleNavigate('dashboard')}
              className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg cursor-pointer"
            >
              <div className="brand-mark w-10 h-10 rounded-2xl flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
              </div>
              <span className="flex flex-col text-left">
                <span className="font-title text-[20px] leading-6 font-bold text-on-surface tracking-[-0.7px]">FinTrack</span>
                <span className="text-[11px] text-on-surface-muted">Finanças pessoais</span>
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar menu"
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Navegação principal" className="flex flex-col gap-5">
            {NAV_GROUPS.map(({ title, items }) => (
              <div key={title} className="flex flex-col gap-1">
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-on-surface-subtle">{title}</p>
              {items.map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`nav-link w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? 'nav-active text-on-primary-container font-semibold'
                      : 'text-on-surface-muted hover:bg-surface-elevated hover:text-on-surface font-medium'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 shrink-0 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.75]'}`}
                    aria-hidden="true"
                  />
                  <span className="font-label text-[14px] leading-5 whitespace-nowrap truncate">
                    {item.label}
                  </span>
                </button>
              );
              })}
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Sidebar Settings & Logout */}
        <div className="p-6 border-t border-outline flex flex-col gap-1">
          <button
            type="button"
            onClick={() => handleNavigate('configuracoes')}
            aria-current={activeRoute === 'configuracoes' ? 'page' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              activeRoute === 'configuracoes'
                ? 'bg-primary-container text-on-primary-container font-semibold'
                : 'text-on-surface-muted hover:bg-surface-elevated hover:text-on-surface font-medium'
            }`}
          >
            <Settings className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="font-label text-[14px] leading-5 whitespace-nowrap">
              Configurações
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              logout();
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-on-surface-muted hover:bg-error-container/50 hover:text-error font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error"
          >
            <LogOut className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="font-label text-[14px] leading-5 whitespace-nowrap">
              Sair
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
