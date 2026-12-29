import { Bell, CheckCheck, Menu, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { ROUTE_TITLES } from './Sidebar';

export function Header({ onOpenSidebar }: { onOpenSidebar: () => void }) {
  const {
    state,
    activeRoute,
    setActiveRoute,
    openNewTxModal,
    markNotificationRead,
    markAllNotificationsRead,
  } = useFinance();

  const [notifOpen, setNotifOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [state.profile.avatarUrl]);

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  const initials = state.profile.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <header className="sticky top-0 z-20 bg-surface/95 backdrop-blur-sm border-b border-outline px-4 lg:px-8 py-4 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Abrir menu"
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated transition-colors shrink-0"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>
        <h1 className="font-headline text-[20px] leading-7 font-semibold tracking-[-0.2px] text-on-surface truncate">
          {ROUTE_TITLES[activeRoute]}
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        {/* Primary CTA: Nova transação */}
        <button
          type="button"
          onClick={() => openNewTxModal()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface transition-colors duration-150 font-label font-medium text-[14px] leading-5 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-[18px] h-[18px] stroke-[2.2]" aria-hidden="true" />
          <span className="hidden sm:inline">Nova transação</span>
          <span className="sm:hidden">Nova</span>
        </button>

        {/* Notifications Popover */}
        <div className="relative" ref={popoverRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label={`Notificações (${unreadCount} não lidas)`}
            aria-expanded={notifOpen}
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface-card text-on-surface-muted border border-outline hover:bg-surface-elevated hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-150 cursor-pointer"
          >
            <Bell className="w-5 h-5" aria-hidden="true" />
          </button>

          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-1.5 -right-1.5 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-primary-container text-on-primary-container border border-primary font-label font-semibold text-[12px] leading-4 tabular-nums"
            >
              {unreadCount}
            </span>
          )}

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-surface-card border border-outline-strong rounded-2xl p-4 z-30 shadow-2xl">
              <div className="flex items-center justify-between pb-3 border-b border-outline">
                <span className="font-title text-[16px] font-semibold text-on-surface">
                  Notificações
                </span>
                {unreadCount > 0 ? (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:text-primary-hover transition-colors cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    Ler todas
                  </button>
                ) : (
                  <span className="text-[12px] font-medium text-on-surface-subtle">
                    Em dia
                  </span>
                )}
              </div>

              <ul className="divide-y divide-outline max-h-72 overflow-y-auto">
                {state.notifications.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => markNotificationRead(item.id)}
                      className={`w-full text-left py-3 flex flex-col gap-1 transition-colors hover:bg-surface-elevated/50 rounded-lg px-1.5 -mx-1.5 cursor-pointer ${
                        item.read ? 'opacity-60' : ''
                      }`}
                    >
                      <span className="font-body text-[13px] leading-5 text-on-surface">
                        {item.message}
                      </span>
                      <span
                        className={`font-label text-[12px] leading-4 ${
                          item.tone === 'warning'
                            ? 'text-warning'
                            : item.tone === 'primary'
                            ? 'text-primary'
                            : item.tone === 'error'
                            ? 'text-error'
                            : 'text-on-surface-subtle'
                        }`}
                      >
                        {item.timestamp}
                        {!item.read ? ' · Nova' : ''}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* User Avatar */}
        <button
          type="button"
          onClick={() => setActiveRoute('configuracoes')}
          className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-outline rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          aria-label="Abrir configurações de perfil"
        >
          {!avatarFailed && state.profile.avatarUrl ? (
            <img
              src={state.profile.avatarUrl}
              alt={state.profile.name}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-9 h-9 rounded-full object-cover border border-outline-strong shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary-container border border-primary/40 flex items-center justify-center font-semibold text-[13px] shrink-0">
              {initials}
            </div>
          )}
          <div className="hidden md:flex flex-col text-left leading-tight">
            <span className="font-label text-[14px] font-medium text-on-surface whitespace-nowrap">
              {state.profile.name}
            </span>
            <span className="font-label text-[12px] text-on-surface-muted whitespace-nowrap">
              {state.profile.plan}
            </span>
          </div>
        </button>
      </div>
    </header>
  );
}
