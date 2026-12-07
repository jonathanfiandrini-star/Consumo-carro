import React from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Fuel,
  History,
  Home,
  LogOut,
  Plus,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { TabId } from '../types/fuel';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { num } from '../utils/fuelMath';
import { getGitHubReleasesUrl } from '../utils/releasesUrl';
import { PWAInstallButton } from './PWAInstallButton';

interface AppShellProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onQuickRefuel: () => void;
  onSignOut: () => void;
  user: User | null;
  latestOdo?: number;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'inicio', label: 'Início', icon: Home },
  { id: 'rel', label: 'Relatórios', icon: BarChart3 },
  { id: 'reg', label: 'Registrar', icon: Plus },
  { id: 'hist', label: 'Histórico', icon: History },
  { id: 'comp', label: 'Comparar', icon: ArrowLeftRight },
];

export function AppShell({
  activeTab,
  onSelectTab,
  onQuickRefuel,
  onSignOut,
  user,
  latestOdo,
  children,
}: AppShellProps) {
  const { isInstalled, isIOS } = usePWAInstall();
  const releasesUrl = getGitHubReleasesUrl();

  return (
    <div className="min-h-screen text-white flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-[#14142e]/95 backdrop-blur-md border-r border-white/10 z-30">
        <div className="px-6 py-6 border-b border-white/10">
          <button
            type="button"
            onClick={() => onSelectTab('inicio')}
            className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316] rounded-md"
          >
            <span className="font-display text-2xl font-bold tracking-tight text-white whitespace-nowrap block">
              Meu Tanque
            </span>
          </button>
        </div>

        <nav
          aria-label="Navegação principal"
          className="flex-1 px-3 py-5 space-y-1"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors duration-150 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316] ${
                  isActive
                    ? 'bg-white/10 text-[#f97316]'
                    : 'text-[#b9b4d6] hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#f97316]' : 'text-[#b9b4d6]'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          {latestOdo ? (
            <div className="px-2">
              <div className="text-xs text-[#b9b4d6]">Hodômetro atual</div>
              <div className="font-num text-sm font-bold text-white mt-0.5">
                {num(latestOdo, 0)} km
              </div>
            </div>
          ) : null}

          <button
            type="button"
            onClick={onQuickRefuel}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-[14px] btn-primary-grad active:scale-[0.99] font-bold text-sm px-4 py-2.5 transition-all duration-150 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            <Fuel className="w-4 h-4 shrink-0" />
            <span>Abastecer</span>
          </button>

          <PWAInstallButton />

          <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {user ? user.displayName || 'Conta Google' : 'Modo local'}
              </div>
              <div className="text-[11px] text-[#b9b4d6] truncate">
                {user ? user.email : 'Salvo neste aparelho'}
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              title={user ? 'Sair da conta' : 'Conectar conta Google'}
              aria-label={user ? 'Sair da conta Google' : 'Conectar conta Google'}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#b9b4d6] hover:text-white hover:bg-white/10 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <div className="px-1 flex items-center justify-between gap-2 text-[11px] text-[#b9b4d6]/75 font-num">
            <span>Versão {__APP_VERSION__}</span>
            {!isInstalled && !isIOS && (
              <a
                href={releasesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#fdba74] hover:text-white underline underline-offset-2 font-sans font-medium"
              >
                Baixar APK
              </a>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-5 lg:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Fixed Bottom Thumb Navigation */}
      <nav
        aria-label="Navegação inferior"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#14142e] border-t border-white/10 px-1 pt-2 pb-[calc(8px+env(safe-area-inset-bottom,0px))]"
      >
        <div className="grid grid-cols-5 items-center max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`min-h-[46px] flex flex-col items-center justify-center gap-1 py-1 px-1 rounded-lg transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316] ${
                  isActive
                    ? 'text-[#f97316]'
                    : 'text-[#b9b4d6] hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
