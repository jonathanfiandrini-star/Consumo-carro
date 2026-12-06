import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'error' | 'info' | 'success';
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  if (!toast) return null;

  const toneClasses =
    toast.tone === 'error'
      ? 'bg-[#7f1d1d] border-red-400/30 text-white'
      : toast.tone === 'success'
      ? 'bg-[#0b2038] border-emerald-400/30 text-white'
      : 'bg-[#14142e] border-white/15 text-white';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 left-4 right-4 lg:left-auto lg:right-6 lg:w-96 z-50 pointer-events-auto"
    >
      <div
        className={`flex items-start gap-3 rounded-[18px] border px-4 py-3.5 shadow-xl backdrop-blur-md transition-all duration-200 ${toneClasses}`}
      >
        {toast.tone === 'error' ? (
          <AlertCircle className="w-5 h-5 text-red-300 shrink-0 mt-0.5" />
        ) : (
          <CheckCircle2 className="w-5 h-5 text-[#34d399] shrink-0 mt-0.5" />
        )}
        <p className="text-sm font-medium leading-snug flex-1">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fechar aviso"
          className="text-[#b9b4d6] hover:text-white p-1 -m-1 rounded-lg transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
