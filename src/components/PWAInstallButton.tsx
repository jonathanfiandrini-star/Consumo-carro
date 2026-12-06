import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex items-center justify-center gap-2 rounded-xl surface-glass hover:bg-white/15 text-white font-semibold transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316] ${
          compact
            ? 'min-h-[38px] px-3 py-1.5 text-xs'
            : 'w-full min-h-[42px] px-4 py-2 text-xs'
        }`}
      >
        <Download className="w-4 h-4 text-[#f97316] shrink-0" />
        <span>Instalar app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center justify-center gap-2 rounded-xl surface-glass hover:bg-white/15 text-white font-semibold transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316] ${
            compact
              ? 'min-h-[38px] px-3 py-1.5 text-xs'
              : 'w-full min-h-[42px] px-4 py-2 text-xs'
          }`}
        >
          <Smartphone className="w-4 h-4 text-[#f97316] shrink-0" />
          <span>Instalar no iPhone</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          >
            <div className="w-full max-w-sm surface-dark rounded-[18px] p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3
                  id="ios-install-title"
                  className="font-display text-lg font-bold text-white"
                >
                  Instalar no iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fechar guia"
                  className="text-[#b9b4d6] hover:text-white p-1 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-sm text-[#b9b4d6] space-y-2 list-decimal list-inside leading-relaxed">
                <li>
                  Toque no botão <strong className="text-white">Compartilhar</strong>{' '}
                  na barra do Safari.
                </li>
                <li>
                  Role e toque em{' '}
                  <strong className="text-white">
                    Adicionar à Tela de Início
                  </strong>
                  .
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] rounded-[12px] bg-white/15 hover:bg-white/20 text-white text-sm font-bold transition-colors"
              >
                Entendi
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
