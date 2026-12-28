import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';

export function Toast() {
  const { toast, dismissToast } = useFinance();
  if (!toast) return null;

  const toneStyles =
    toast.tone === 'error'
      ? 'bg-error-container text-on-error-container border-error'
      : toast.tone === 'info'
      ? 'bg-info-container text-on-info-container border-info'
      : 'bg-success-container text-on-success-container border-primary';

  const Icon =
    toast.tone === 'error'
      ? AlertCircle
      : toast.tone === 'info'
      ? Info
      : CheckCircle2;

  return (
    <div
      role="status"
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-xl max-w-sm ${toneStyles}`}
    >
      <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
      <span className="font-label text-[14px] font-medium">{toast.message}</span>
      <button
        type="button"
        onClick={dismissToast}
        aria-label="Fechar aviso"
        className="ml-1 opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}
