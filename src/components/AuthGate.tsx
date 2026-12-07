import { useState } from 'react';
import { Cloud, ShieldCheck, Smartphone } from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { getGitHubReleasesUrl } from '../utils/releasesUrl';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthGateProps {
  localRecordsCount: number;
  onContinueLocal: () => void;
}

export function AuthGate({ localRecordsCount, onContinueLocal }: AuthGateProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { isInstalled, isIOS } = usePWAInstall();
  const releasesUrl = getGitHubReleasesUrl();
  const isNativeAPK =
    typeof window !== 'undefined' &&
    Boolean(
      (
        window as unknown as {
          Capacitor?: { isNativePlatform?: () => boolean };
        }
      ).Capacitor?.isNativePlatform?.()
    );

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Login cancelado. Tente novamente quando quiser entrar.');
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg(
          'O navegador bloqueou a janela de login. Permita pop-ups para continuar.'
        );
      } else {
        setErrorMsg(
          'Não foi possível entrar com sua conta Google. Tente novamente.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 text-white">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Meu Tanque
          </h1>
          <p className="text-sm text-[#b9b4d6]">
            Controle de consumo de combustível e despesas do seu veículo
          </p>
        </div>

        <section className="surface-dark rounded-[18px] p-6 sm:p-7 space-y-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-white font-display text-lg font-bold">
              <Cloud className="w-5 h-5 text-[#f97316] shrink-0" />
              <h2>Sincronize seus registros na nuvem</h2>
            </div>
            <p className="text-[13px] text-[#b9b4d6] leading-relaxed">
              Entre com sua conta Google para salvar todos os abastecimentos,
              despesas, receitas e lembretes. Se você trocar de celular, seus
              dados estarão protegidos e disponíveis na hora.
            </p>
          </div>

          {localRecordsCount > 0 && (
            <div className="surface-glass rounded-[14px] p-3.5 text-[13px] text-[#b9b4d6] leading-snug">
              <strong className="text-white font-num">
                {localRecordsCount}{' '}
                {localRecordsCount === 1 ? 'registro salvo' : 'registros salvos'}
              </strong>{' '}
              neste aparelho — ao entrar, você poderá enviá-los para sua conta
              Google.
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-[12px] bg-[#7f1d1d] border border-red-400/30 px-3.5 py-2.5 text-[13px] text-white"
            >
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full min-h-[52px] rounded-[14px] btn-primary-grad active:scale-[0.99] disabled:opacity-60 font-bold text-base flex items-center justify-center gap-3 px-5 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            <svg
              aria-hidden="true"
              className="w-5 h-5 shrink-0 bg-white rounded-full p-0.5"
              viewBox="0 0 24 24"
            >
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>{loading ? 'Conectando...' : 'Entrar com Google'}</span>
          </button>

          <button
            type="button"
            onClick={onContinueLocal}
            className={`w-full min-h-[48px] rounded-[14px] text-sm font-semibold flex items-center justify-center gap-2.5 px-4 transition-colors ${
              isNativeAPK
                ? 'bg-white/15 hover:bg-white/20 text-white border border-white/20'
                : 'surface-glass hover:bg-white/10 text-[#b9b4d6] hover:text-white'
            }`}
          >
            <Smartphone className="w-4 h-4 text-[#f97316] shrink-0" />
            <span>Usar neste aparelho (sem login)</span>
          </button>

          {isNativeAPK && (
            <p className="text-xs text-[#b9b4d6]/90 text-center leading-relaxed">
              No modo APK offline seus dados ficam salvos neste aparelho. Para
              sincronizar com sua conta Google, ative o GitHub Pages do
              repositório.
            </p>
          )}

          <div className="flex items-center justify-center gap-2 text-xs text-[#b9b4d6]">
            <ShieldCheck className="w-4 h-4 text-[#34d399] shrink-0" />
            <span>Acesso privado e exclusivo da sua conta Google</span>
          </div>
        </section>

        <div className="flex flex-col items-center gap-3">
          <div className="w-full max-w-[220px]">
            <PWAInstallButton />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#b9b4d6]/75 font-num">
            <span>Versão {__APP_VERSION__}</span>
            {!isInstalled && !isIOS && (
              <a
                href={releasesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#fdba74] hover:text-white underline underline-offset-4 font-sans font-medium"
              >
                Baixar APK (Android)
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
