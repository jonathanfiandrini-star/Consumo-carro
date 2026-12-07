import { useState } from 'react';
import { Fuel, LogOut, Plus, Trash2, UploadCloud } from 'lucide-react';
import { User } from 'firebase/auth';
import { ReminderRecord, TankRecord } from '../types/fuel';
import {
  brl,
  buildFuelComparison,
  calcFuelStats,
  dfmt,
  num,
} from '../utils/fuelMath';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { getGitHubReleasesUrl } from '../utils/releasesUrl';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeViewProps {
  records: TankRecord[];
  user: User | null;
  pendingLocalCount: number;
  migratingLocal: boolean;
  onImportLocalRecords: () => void;
  onDismissLocalImport: () => void;
  onSignOut: () => void;
  onOpenForm: (type: 'fuel' | 'rem') => void;
  onDeleteRecord: (id: string) => void;
}

export function HomeView({
  records,
  user,
  pendingLocalCount,
  migratingLocal,
  onImportLocalRecords,
  onDismissLocalImport,
  onSignOut,
  onOpenForm,
  onDeleteRecord,
}: HomeViewProps) {
  const [ethanolPrice, setEthanolPrice] = useState('');
  const [gasolinePrice, setGasolinePrice] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const { isInstalled, isIOS } = usePWAInstall();
  const releasesUrl = getGitHubReleasesUrl();

  const currentYear = String(new Date().getFullYear());
  const annualSpend = records.reduce((sum, r) => {
    if (
      (r.type === 'fuel' || r.type === 'exp') &&
      r.date.slice(0, 4) === currentYear
    ) {
      return sum + r.total;
    }
    return sum;
  }, 0);

  const stats = calcFuelStats(records);
  const comparison = buildFuelComparison(records, stats);

  const upcomingReminders = records
    .filter((r): r is ReminderRecord => r.type === 'rem')
    .slice()
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .slice(0, 5);

  const eVal = parseFloat(ethanolPrice);
  const gVal = parseFloat(gasolinePrice);
  const hasFlexInput = eVal > 0 && gVal > 0;
  const flexRatio = hasFlexInput ? eVal / gVal : 0;
  const recommendEthanol = hasFlexInput && flexRatio <= 0.7;

  const handleRemove = (id: string) => {
    if (confirmId === id) {
      onDeleteRecord(id);
      setConfirmId(null);
    } else {
      setConfirmId(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header row with mobile-accessible account sign-out */}
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-[26px] sm:text-3xl font-bold tracking-tight text-white">
          Meu Tanque
        </h1>

        <div className="lg:hidden flex items-center gap-2">
          <PWAInstallButton compact />
          <span className="text-xs text-[#b9b4d6] truncate max-w-[110px]">
            {user ? user.displayName || user.email : 'Modo local'}
          </span>
          <button
            type="button"
            onClick={onSignOut}
            aria-label={user ? 'Sair da conta Google' : 'Conectar conta Google'}
            className="min-h-[38px] px-2.5 py-1.5 rounded-xl surface-glass text-xs font-semibold text-[#b9b4d6] hover:text-white flex items-center gap-1.5 shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{user ? 'Sair' : 'Entrar'}</span>
          </button>
        </div>
      </div>

      {/* Optional Local-to-Cloud Import Banner */}
      {pendingLocalCount > 0 && (
        <section className="surface-glass rounded-[18px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-display text-base font-bold text-white">
              <UploadCloud className="w-5 h-5 text-[#34d399] shrink-0" />
              <span>Registros salvos neste aparelho</span>
            </div>
            <p className="text-[13px] text-[#b9b4d6]">
              Encontramos{' '}
              <strong className="font-num text-white">
                {pendingLocalCount}{' '}
                {pendingLocalCount === 1 ? 'registro' : 'registros'}
              </strong>{' '}
              salvos localmente. Deseja importá-los para sua conta Google?
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={migratingLocal}
              onClick={onImportLocalRecords}
              className="min-h-[42px] px-4 py-2 rounded-[12px] btn-primary-grad font-bold text-xs whitespace-nowrap disabled:opacity-60"
            >
              {migratingLocal ? 'Importando...' : 'Importar agora'}
            </button>
            <button
              type="button"
              disabled={migratingLocal}
              onClick={onDismissLocalImport}
              className="min-h-[42px] px-3 py-2 rounded-[12px] bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#b9b4d6] hover:text-white whitespace-nowrap"
            >
              Dispensar
            </button>
          </div>
        </section>
      )}

      {/* Main Dark Hero Card */}
      <section className="surface-dark rounded-[18px] p-5 sm:p-6">
        <div className="text-[13px] text-[#b9b4d6]">
          Gasto anual com seu veículo
        </div>
        <div className="font-num text-[32px] sm:text-4xl font-bold text-white mt-1 leading-tight">
          {brl(annualSpend)}
        </div>
        <button
          type="button"
          onClick={() => onOpenForm('fuel')}
          className="w-full min-h-[52px] mt-4 rounded-[14px] btn-primary-grad active:scale-[0.99] font-bold text-lg flex items-center justify-center gap-2 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
        >
          <Fuel className="w-5 h-5 shrink-0" />
          <span>Abastecer</span>
        </button>
      </section>

      {/* Two-Column Desktop Grid / Stacked Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Calculadora flex */}
        <section>
          <h2 className="font-display text-[19px] font-bold text-white mb-2.5">
            Calculadora flex
          </h2>
          <div className="surface-glass rounded-[18px] p-4 sm:p-5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="flex-ethanol"
                  className="block text-[13px] text-[#b9b4d6] mb-1.5"
                >
                  Etanol (R$/L)
                </label>
                <input
                  id="flex-ethanol"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  value={ethanolPrice}
                  onChange={(e) => setEthanolPrice(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] input-glass font-num text-base focus:outline-none focus:border-[#f97316]"
                />
              </div>

              <div>
                <label
                  htmlFor="flex-gasoline"
                  className="block text-[13px] text-[#b9b4d6] mb-1.5"
                >
                  Gasolina (R$/L)
                </label>
                <input
                  id="flex-gasoline"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  value={gasolinePrice}
                  onChange={(e) => setGasolinePrice(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] input-glass font-num text-base focus:outline-none focus:border-[#f97316]"
                />
              </div>
            </div>

            <div className="mt-3.5 text-[13px] text-[#b9b4d6] leading-relaxed">
              {hasFlexInput ? (
                <div className="space-y-1">
                  <p>
                    Etanol custa{' '}
                    <strong className="font-num text-white">
                      {num(flexRatio * 100, 0)}%
                    </strong>{' '}
                    da gasolina. Compensa abastecer com{' '}
                    <strong
                      className={
                        recommendEthanol ? 'text-[#34d399]' : 'text-[#f97316]'
                      }
                    >
                      {recommendEthanol ? 'etanol' : 'gasolina'}
                    </strong>{' '}
                    (limite: 70%).
                  </p>
                  {comparison.ethanolYieldRatioPercent !== null && (
                    <p className="text-xs text-[#b9b4d6]/90">
                      Seu histórico aponta rendimento de{' '}
                      <span className="font-num text-white">
                        {num(comparison.ethanolYieldRatioPercent, 0)}%
                      </span>
                      .
                    </p>
                  )}
                </div>
              ) : (
                <span>Informe os dois preços.</span>
              )}
            </div>
          </div>
        </section>

        {/* Lembretes */}
        <section>
          <div className="flex items-center justify-between gap-4 mb-2.5">
            <h2 className="font-display text-[19px] font-bold text-white">
              Lembretes
            </h2>
            <button
              type="button"
              onClick={() => onOpenForm('rem')}
              className="text-xs font-semibold text-[#fdba74] hover:text-white flex items-center gap-1 py-1 px-2 rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Novo</span>
            </button>
          </div>

          {upcomingReminders.length > 0 ? (
            <div className="space-y-3">
              {upcomingReminders.map((r) => (
                <div
                  key={r.id}
                  className="surface-glass rounded-[18px] p-4 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white text-base truncate">
                      {r.title}
                    </div>
                    <div className="text-[13px] text-[#b9b4d6] font-num mt-0.5">
                      {dfmt(r.date)}
                      {r.odo ? ` · aos ${num(r.odo, 0)} km` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemove(r.id)}
                    className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
                      confirmId === r.id
                        ? 'bg-red-500/30 text-white'
                        : 'text-[#b9b4d6] hover:text-white'
                    }`}
                    aria-label={
                      confirmId === r.id
                        ? `Confirmar exclusão de ${r.title}`
                        : `Excluir lembrete ${r.title}`
                    }
                  >
                    {confirmId === r.id ? (
                      'Confirmar?'
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="surface-glass rounded-[18px] py-8 px-4 text-center text-[13px] text-[#b9b4d6]">
              Nenhum lembrete. Crie um em Registrar.
            </div>
          )}
        </section>
      </div>

      <footer className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-x-3 gap-y-1 text-xs text-[#b9b4d6]/75 font-num">
        <span>Meu Tanque · v{__APP_VERSION__}</span>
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
      </footer>
    </div>
  );
}
