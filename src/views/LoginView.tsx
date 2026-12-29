import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  PiggyBank,
  ShieldCheck,
  TrendingUp,
  User,
  Wallet,
} from 'lucide-react';
import React, { useState } from 'react';
import { useFinance } from '../context/FinanceContext';

type AuthMode = 'login' | 'register';

const PREVIEW_BARS = [
  { label: 'Jul', inc: 68, exp: 48 },
  { label: 'Ago', inc: 74, exp: 52 },
  { label: 'Set', inc: 70, exp: 44 },
  { label: 'Out', inc: 79, exp: 49 },
  { label: 'Nov', inc: 83, exp: 50 },
  { label: 'Dez', inc: 92, exp: 46 },
];

export function LoginView() {
  const { loginWithCredentials, registerAccount, loginAsDemo } = useFinance();

  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setPassword('');
    setConfirmPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Informe um endereço de e-mail válido.');
      return;
    }

    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    if (mode === 'register') {
      if (!name.trim()) {
        setError('Informe seu nome completo.');
        return;
      }
      if (password !== confirmPassword) {
        setError('As senhas não conferem.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const result =
        mode === 'login'
          ? await loginWithCredentials(trimmedEmail, password, remember)
          : await registerAccount(name.trim(), trimmedEmail, password, remember);

      if (!result.ok) {
        setError(result.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex items-stretch">
      {/* Left Brand Showcase Panel (desktop) */}
      <aside className="hidden lg:flex lg:w-[52%] xl:w-[54%] bg-surface-card border-r border-outline p-12 xl:p-16 flex-col justify-between relative overflow-hidden">
        {/* Subtle emerald radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-primary/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-info/10 blur-3xl"
        />

        {/* Brand */}
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-on-primary shrink-0">
            <TrendingUp className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
          </div>
          <span className="font-title text-[20px] font-semibold tracking-[-0.2px] text-on-surface">
            FinTrack
          </span>
        </div>

        {/* Hero Copy + Compact Dashboard Preview */}
        <div className="relative z-10 flex flex-col gap-8 max-w-lg my-auto py-8">
          <div className="flex flex-col gap-3">
            <h1 className="font-headline text-[36px] leading-[44px] font-bold tracking-[-0.75px] text-on-surface [text-wrap:balance]">
              Controle claro das suas finanças em um só lugar.
            </h1>
            <p className="font-body text-[15px] leading-6 text-on-surface-muted">
              Acompanhe receitas, despesas, contas, cartões, orçamentos e metas com gráficos diretos e sem complicação.
            </p>
          </div>

          {/* Preview Card echoing Dashboard */}
          <div className="rounded-2xl bg-surface border border-outline p-5 flex flex-col gap-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-label text-[12px] text-on-surface-muted">Saldo consolidado</p>
                <p className="font-headline text-[24px] leading-8 font-semibold text-on-surface tabular-nums">
                  R$ 42.850,90
                </p>
                <p className="font-body text-[12px] text-primary tabular-nums">
                  +8,2% vs. mês anterior
                </p>
              </div>
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-primary-container text-on-primary-container shrink-0">
                <Wallet className="w-5 h-5" aria-hidden="true" />
              </span>
            </div>

            <div className="grid grid-cols-6 gap-3 items-end h-24 pt-2 border-b border-outline pb-2">
              {PREVIEW_BARS.map((bar) => (
                <div key={bar.label} className="flex items-end justify-center gap-1 h-full">
                  <div
                    className="w-2.5 rounded-t-sm bg-primary"
                    style={{ height: `${bar.inc}%` }}
                  />
                  <div
                    className="w-2.5 rounded-t-sm bg-error/90"
                    style={{ height: `${bar.exp}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-6 gap-3 text-center -mt-3">
              {PREVIEW_BARS.map((bar) => (
                <span
                  key={bar.label}
                  className={`font-label text-[11px] ${
                    bar.label === 'Dez' ? 'text-on-surface font-semibold' : 'text-on-surface-subtle'
                  }`}
                >
                  {bar.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Quiet Feature Strip */}
        <div className="relative z-10 grid grid-cols-2 gap-4 pt-6 border-t border-outline">
          <div className="flex items-center gap-2.5 text-[13px] text-on-surface-muted">
            <PiggyBank className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <span>Metas e orçamentos por categoria</span>
          </div>
          <div className="flex items-center gap-2.5 text-[13px] text-on-surface-muted">
            <ShieldCheck className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <span>Dados salvos neste navegador</span>
          </div>
        </div>
      </aside>

      {/* Right Auth Form Panel */}
      <main className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md flex flex-col gap-6">
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden items-center gap-2.5 justify-center mb-2">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-on-primary shrink-0">
              <TrendingUp className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
            </div>
            <span className="font-title text-[20px] font-semibold text-on-surface">
              FinTrack
            </span>
          </div>

          <div className="bg-surface-card border border-outline rounded-2xl p-6 sm:p-8 flex flex-col gap-6">
            <header className="flex flex-col gap-1.5">
              <h2 className="font-headline text-[24px] leading-8 font-semibold tracking-[-0.3px] text-on-surface">
                {mode === 'login' ? 'Entrar na sua conta' : 'Criar sua conta'}
              </h2>
              <p className="font-body text-[14px] text-on-surface-muted">
                {mode === 'login'
                  ? 'Acesse seu painel financeiro com seu e-mail e senha.'
                  : 'Preencha os dados abaixo para começar a usar o FinTrack.'}
              </p>
            </header>

            {/* Segmented Switch: Entrar / Criar conta */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-surface border border-outline rounded-xl">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 rounded-lg text-[14px] font-medium transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-2 rounded-lg text-[14px] font-medium transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                Criar conta
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              {mode === 'register' && (
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-medium text-on-surface-muted">
                    Nome completo
                  </span>
                  <div className="relative flex items-center">
                    <User
                      className="w-4 h-4 text-on-surface-subtle absolute left-3.5 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setError(null);
                      }}
                      placeholder="Ex.: Rafael Mendes"
                      className="w-full rounded-xl bg-surface border border-outline-strong pl-10 pr-3.5 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                </label>
              )}

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-medium text-on-surface-muted">
                  E-mail
                </span>
                <div className="relative flex items-center">
                  <Mail
                    className="w-4 h-4 text-on-surface-subtle absolute left-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError(null);
                    }}
                    placeholder="voce@exemplo.com"
                    className="w-full rounded-xl bg-surface border border-outline-strong pl-10 pr-3.5 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-medium text-on-surface-muted">
                  Senha
                </span>
                <div className="relative flex items-center">
                  <Lock
                    className="w-4 h-4 text-on-surface-subtle absolute left-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError(null);
                    }}
                    placeholder={mode === 'login' ? 'Sua senha' : 'Mínimo 6 caracteres'}
                    className="w-full rounded-xl bg-surface border border-outline-strong pl-10 pr-10 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    className="absolute right-3 text-on-surface-subtle hover:text-on-surface transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </label>

              {mode === 'register' && (
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-medium text-on-surface-muted">
                    Confirmar senha
                  </span>
                  <div className="relative flex items-center">
                    <Lock
                      className="w-4 h-4 text-on-surface-subtle absolute left-3.5 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setError(null);
                      }}
                      placeholder="Repita a senha"
                      className="w-full rounded-xl bg-surface border border-outline-strong pl-10 pr-3.5 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                </label>
              )}

              <label className="flex items-center gap-2 cursor-pointer select-none pt-0.5">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 accent-primary rounded cursor-pointer"
                />
                <span className="font-body text-[13px] text-on-surface-muted">
                  Manter conectado neste navegador
                </span>
              </label>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl bg-error-container/60 border border-error/50 px-3.5 py-2.5 text-[13px] text-on-error-container"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 font-label text-[14px] font-semibold transition-colors cursor-pointer"
              >
                <span>
                  {submitting
                    ? 'Aguarde...'
                    : mode === 'login'
                    ? 'Entrar no FinTrack'
                    : 'Criar conta e entrar'}
                </span>
                {!submitting && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
              </button>
            </form>

            {/* Divider */}
            <div className="relative flex items-center py-1">
              <div className="flex-1 border-t border-outline" />
              <span className="px-3 text-[12px] text-on-surface-subtle">ou</span>
              <div className="flex-1 border-t border-outline" />
            </div>

            <button
              type="button"
              onClick={loginAsDemo}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-surface-elevated border border-outline-strong hover:border-primary text-on-surface font-label text-[14px] font-medium transition-colors cursor-pointer"
            >
              Entrar como Rafael Mendes (demo)
            </button>
          </div>

          <p className="text-center font-body text-[12px] text-on-surface-subtle px-2">
            Autenticação e dados financeiros salvos localmente neste navegador.
          </p>
        </div>
      </main>
    </div>
  );
}
