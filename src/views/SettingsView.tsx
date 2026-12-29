import {
  Camera,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useFinance } from '../context/FinanceContext';

function resizeImageToDataUrl(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler a imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem inválido.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Não foi possível processar a imagem.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function SettingsView() {
  const {
    state,
    updateProfile,
    updateNotificationPrefs,
    setTheme,
    importStateJSON,
    resetDemoData,
    isDemo,
    showToast,
  } = useFinance();

  const [name, setName] = useState(state.profile.name);
  const [email, setEmail] = useState(state.profile.email);
  const [plan, setPlan] = useState(state.profile.plan);
  const [currency, setCurrency] = useState<'BRL' | 'USD' | 'EUR'>(state.profile.currency);
  const [avatarUrl, setAvatarUrl] = useState(state.profile.avatarUrl);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [avatarPreviewFailed, setAvatarPreviewFailed] = useState(false);

  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const savedTimerRef = useRef<number | null>(null);

  // Sync form fields whenever global profile changes (e.g. import JSON or reset)
  useEffect(() => {
    setName(state.profile.name);
    setEmail(state.profile.email);
    setPlan(state.profile.plan);
    setCurrency(state.profile.currency);
    setAvatarUrl(state.profile.avatarUrl);
    setAvatarPreviewFailed(false);
  }, [state.profile]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    };
  }, []);

  const isDirty =
    name.trim() !== state.profile.name ||
    email.trim() !== state.profile.email ||
    plan.trim() !== state.profile.plan ||
    currency !== state.profile.currency ||
    avatarUrl !== state.profile.avatarUrl;

  const initials = (name.trim() || state.profile.name || 'U')
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPlan = plan.trim() || 'Plano Pessoal';

    if (!trimmedName) {
      setFormError('Informe o nome completo para salvar o perfil.');
      return;
    }

    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Informe um endereço de e-mail válido.');
      return;
    }

    setFormError(null);
    updateProfile({
      name: trimmedName,
      firstName: trimmedName.split(/\s+/)[0] || trimmedName,
      email: trimmedEmail,
      plan: trimmedPlan,
      currency,
      avatarUrl,
    });

    setSavedFeedback(true);
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => setSavedFeedback(false), 3000);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).');
      return;
    }
    try {
      const dataUrl = await resizeImageToDataUrl(file, 256);
      setAvatarUrl(dataUrl);
      setAvatarPreviewFailed(false);
      setFormError(null);
      updateProfile({ avatarUrl: dataUrl });
    } catch {
      setFormError('Não foi possível carregar a foto selecionada.');
    }
  };

  const handleRemoveAvatar = () => {
    setAvatarUrl('');
    setAvatarPreviewFailed(false);
    updateProfile({ avatarUrl: '' });
  };

  const handleExportBackup = () => {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'fintrack-backup.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Backup JSON baixado!');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importStateJSON(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <section className="flex flex-col gap-1">
        <h2 className="font-headline text-[24px] leading-8 font-semibold tracking-[-0.3px] text-on-surface">
          Configurações
        </h2>
        <p className="font-body text-[14px] text-on-surface-muted">
          Gerencie seu perfil, aparência, notificações e backup local dos dados.
        </p>
      </section>

      {/* Profile */}
      <section className="bg-surface-card border border-outline rounded-2xl p-6 flex flex-col gap-5">
        <header>
          <h3 className="font-title text-[18px] font-semibold text-on-surface">Perfil e moeda</h3>
          <p className="font-body text-[13px] text-on-surface-muted">
            Informações exibidas na saudação e no cabeçalho do FinTrack.
          </p>
        </header>

        {/* Avatar Row */}
        <div className="flex flex-wrap items-center gap-4 pb-5 border-b border-outline">
          {!avatarPreviewFailed && avatarUrl ? (
            <img
              src={avatarUrl}
              alt={name || 'Avatar do perfil'}
              referrerPolicy="no-referrer"
              onError={() => setAvatarPreviewFailed(true)}
              className="w-16 h-16 rounded-full object-cover border border-outline-strong shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-primary-container text-on-primary-container border border-primary/40 flex items-center justify-center font-semibold text-[20px] shrink-0">
              {initials}
            </div>
          )}

          <div className="flex flex-col gap-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-elevated border border-outline-strong text-[13px] font-medium text-on-surface hover:border-primary transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
                Alterar foto
              </button>
              {avatarUrl && (
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13px] font-medium text-on-surface-muted hover:text-error hover:bg-error-container/50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  Remover foto
                </button>
              )}
            </div>
            <p className="font-body text-[12px] text-on-surface-subtle">
              PNG, JPG ou WebP. A imagem é redimensionada e salva no navegador.
            </p>
          </div>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarUpload}
            className="hidden"
          />
        </div>

        <form onSubmit={handleSaveProfile} noValidate className="flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] text-on-surface-muted">Nome completo</span>
              <input
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setFormError(null);
                  setSavedFeedback(false);
                }}
                placeholder="Seu nome completo"
                className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-subtle focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] text-on-surface-muted">E-mail</span>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFormError(null);
                  setSavedFeedback(false);
                }}
                placeholder="seu.email@exemplo.com"
                className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-subtle focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] text-on-surface-muted">Rótulo / Plano</span>
              <input
                value={plan}
                onChange={(e) => {
                  setPlan(e.target.value);
                  setSavedFeedback(false);
                }}
                placeholder="Ex.: Plano Pro"
                className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-subtle focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] text-on-surface-muted">Moeda principal</span>
              <select
                value={currency}
                onChange={(e) => {
                  setCurrency(e.target.value as 'BRL' | 'USD' | 'EUR');
                  setSavedFeedback(false);
                }}
                className="rounded-xl bg-surface border border-outline-strong px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none cursor-pointer"
              >
                <option value="BRL">Real Brasileiro (R$)</option>
                <option value="USD">Dólar Americano ($)</option>
                <option value="EUR">Euro (€)</option>
              </select>
            </label>
          </div>

          {formError && (
            <p role="alert" className="text-[13px] text-error font-medium">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="min-h-[20px]">
              {savedFeedback && (
                <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  Alterações do perfil salvas!
                </span>
              )}
              {!savedFeedback && isDirty && (
                <span className="text-[13px] text-warning font-medium">
                  Você tem alterações não salvas.
                </span>
              )}
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover font-label text-[14px] font-medium transition-colors cursor-pointer"
            >
              Salvar perfil
            </button>
          </div>
        </form>
      </section>

      {/* Appearance & Privacy */}
      <section className="bg-surface-card border border-outline rounded-2xl p-6 flex flex-col gap-5">
        <header>
          <h3 className="font-title text-[18px] font-semibold text-on-surface">
            Aparência e privacidade
          </h3>
        </header>

        <div className="flex flex-col divide-y divide-outline">
          <div className="flex items-center justify-between gap-4 pb-4">
            <div>
              <p className="font-label text-[14px] font-medium text-on-surface">Tema da interface</p>
              <p className="font-body text-[13px] text-on-surface-muted">
                Escolha entre o modo escuro padrão ou o modo claro.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-surface border border-outline rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium cursor-pointer ${
                  state.theme === 'dark'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                <Moon className="w-4 h-4" aria-hidden="true" />
                Escuro
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium cursor-pointer ${
                  state.theme === 'light'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                <Sun className="w-4 h-4" aria-hidden="true" />
                Claro
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-4">
            <div>
              <p className="font-label text-[14px] font-medium text-on-surface">Ocultar valores</p>
              <p className="font-body text-[13px] text-on-surface-muted">
                Substitui saldos e valores monetários por pontos de privacidade.
              </p>
            </div>
            <button
              type="button"
              onClick={() => updateProfile({ hideBalances: !state.profile.hideBalances })}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-elevated border border-outline-strong text-[13px] font-medium text-on-surface hover:border-primary transition-colors cursor-pointer shrink-0"
            >
              {state.profile.hideBalances ? (
                <>
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  Mostrar valores
                </>
              ) : (
                <>
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                  Ocultar valores
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Notifications */}
      <section className="bg-surface-card border border-outline rounded-2xl p-6 flex flex-col gap-4">
        <header>
          <h3 className="font-title text-[18px] font-semibold text-on-surface">
            Preferências de alerta
          </h3>
        </header>

        <div className="flex flex-col divide-y divide-outline">
          {(
            [
              {
                key: 'cardClosing',
                title: 'Fechamento de faturas',
                desc: 'Avisar 3 dias antes do fechamento dos cartões de crédito.',
              },
              {
                key: 'budgetAlerts',
                title: 'Limite de orçamentos',
                desc: 'Alertar quando uma categoria ultrapassar 80% do limite mensal.',
              },
              {
                key: 'goalMilestones',
                title: 'Progresso de metas',
                desc: 'Notificar ao atingir marcos de 50%, 80% e 100% da meta.',
              },
              {
                key: 'monthlyReport',
                title: 'Resumo mensal',
                desc: 'Gerar resumo consolidado ao final de cada mês.',
              },
            ] as const
          ).map((item) => {
            const checked = state.notificationPrefs[item.key];
            return (
              <label
                key={item.key}
                className="flex items-center justify-between gap-4 py-3.5 cursor-pointer"
              >
                <div>
                  <p className="font-label text-[14px] font-medium text-on-surface">{item.title}</p>
                  <p className="font-body text-[13px] text-on-surface-muted">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) =>
                    updateNotificationPrefs({ [item.key]: e.target.checked })
                  }
                  className="w-5 h-5 accent-primary rounded cursor-pointer shrink-0"
                />
              </label>
            );
          })}
        </div>
      </section>

      {/* Data Management */}
      <section className="bg-surface-card border border-outline rounded-2xl p-6 flex flex-col gap-4">
        <header>
          <h3 className="font-title text-[18px] font-semibold text-on-surface">
            Backup e dados locais
          </h3>
          <p className="font-body text-[13px] text-on-surface-muted">
            Seus registros são salvos automaticamente no navegador. Exporte uma cópia quando desejar.
          </p>
        </header>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-elevated border border-outline-strong text-[14px] font-medium text-on-surface hover:border-primary transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Exportar backup JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-elevated border border-outline-strong text-[14px] font-medium text-on-surface hover:border-primary transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            Importar JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          {isDemo && (!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-error hover:bg-error-container/60 text-[14px] font-medium transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Restaurar dados iniciais
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setConfirmReset(false);
                }}
                className="px-4 py-2.5 rounded-xl bg-error text-white text-[14px] font-medium cursor-pointer"
              >
                Confirmar restauração
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2.5 rounded-xl text-[14px] text-on-surface-muted hover:text-on-surface cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
