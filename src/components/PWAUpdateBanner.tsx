import { useEffect } from 'react';
import { RefreshCw, WifiOff, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function PWAUpdateBanner() {
  const isOnline = useOnlineStatus();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      // Check for updates periodically and when returning to the app
      const intervalId = window.setInterval(() => {
        registration.update().catch(() => {});
      }, 60 * 60 * 1000);

      const onVisibility = () => {
        if (document.visibilityState === 'visible') {
          registration.update().catch(() => {});
        }
      };
      document.addEventListener('visibilitychange', onVisibility);
      return () => {
        window.clearInterval(intervalId);
        document.removeEventListener('visibilitychange', onVisibility);
      };
    },
  });

  useEffect(() => {
    const onFocus = () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker
          .getRegistration()
          .then((reg) => reg?.update().catch(() => {}))
          .catch(() => {});
      }
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  return (
    <>
      {needRefresh && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-4 right-4 lg:left-auto lg:right-6 lg:w-[400px] z-50"
        >
          <div className="surface-dark rounded-[18px] border border-[#f97316]/50 p-4 shadow-2xl flex items-start gap-3">
            <RefreshCw className="w-5 h-5 text-[#f97316] shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0 space-y-2.5">
              <div>
                <div className="font-display text-sm font-bold text-white">
                  Nova atualização disponível
                </div>
                <p className="text-xs text-[#b9b4d6] mt-0.5 leading-snug">
                  Uma versão mais recente do Meu Tanque já está pronta para
                  aplicar.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateServiceWorker(true)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-[10px] btn-primary-grad text-xs font-bold whitespace-nowrap"
                >
                  Atualizar agora
                </button>
                <button
                  type="button"
                  onClick={() => setNeedRefresh(false)}
                  className="min-h-[38px] px-3 py-1.5 rounded-[10px] bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#b9b4d6] hover:text-white whitespace-nowrap"
                >
                  Depois
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              aria-label="Fechar aviso de atualização"
              className="text-[#b9b4d6] hover:text-white p-1 -m-1 rounded-lg shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-5 left-4 z-40 flex items-center gap-2 rounded-xl bg-[#0b2038] border border-amber-400/35 px-3.5 py-2 text-xs font-medium text-amber-200 shadow-lg"
        >
          <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
          <span>Sem internet — modo offline</span>
        </div>
      )}
    </>
  );
}
