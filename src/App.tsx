import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { AppShell } from './components/AppShell';
import { AuthGate } from './components/AuthGate';
import { CompareView } from './components/CompareView';
import { HistoryView } from './components/HistoryView';
import { HomeView } from './components/HomeView';
import { PWAUpdateBanner } from './components/PWAUpdateBanner';
import { RegisterView } from './components/RegisterView';
import { ReportsView } from './components/ReportsView';
import { ToastBanner, ToastMessage } from './components/ToastBanner';
import { auth } from './firebase';
import {
  deleteRecordFromCloud,
  ensureUserProfile,
  saveRecordsToCloud,
  subscribeUserRecords,
} from './services/tankFirestore';
import { FuelRecord, RecordType, TabId, TankRecord } from './types/fuel';
import { loadTankState, saveTankState } from './utils/storage';

const LOCAL_MODE_KEY = 'meu-tanque-local-mode';

function getLocalStoredRecords(): TankRecord[] {
  try {
    const raw = localStorage.getItem('meu-tanque-v1');
    if (!raw) return [];
    const parsed = loadTankState();
    return parsed.recs || [];
  } catch {
    return [];
  }
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [localMode, setLocalMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LOCAL_MODE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [records, setRecords] = useState<TankRecord[]>([]);
  const [recordsLoaded, setRecordsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('inicio');
  const [activeForm, setActiveForm] = useState<RecordType | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [migratingLocal, setMigratingLocal] = useState(false);
  const [migrationDismissed, setMigrationDismissed] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  const showToast = useCallback(
    (text: string, tone: 'error' | 'info' | 'success' = 'info') => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), text, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 3200);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        if (!localMode) {
          setRecords([]);
          setRecordsLoaded(false);
        }
      } else {
        setLocalMode(false);
        try {
          localStorage.removeItem(LOCAL_MODE_KEY);
          const dismissed =
            localStorage.getItem(`meu-tanque-migrated-${firebaseUser.uid}`) ===
            '1';
          setMigrationDismissed(dismissed);
        } catch {
          setMigrationDismissed(false);
        }
      }
    });
    return unsubscribe;
  }, [localMode]);

  useEffect(() => {
    if (!authReady || user || !localMode) return;
    const state = loadTankState();
    setRecords(state.recs);
    setRecordsLoaded(true);
  }, [authReady, user, localMode]);

  useEffect(() => {
    if (!authReady || !user) return;

    let cancelled = false;
    let unsubscribeRecords: (() => void) | null = null;

    ensureUserProfile(user)
      .then(() => {
        if (cancelled) return;
        unsubscribeRecords = subscribeUserRecords(
          user.uid,
          (cloudRecs) => {
            setRecords(cloudRecs);
            setRecordsLoaded(true);
          },
          (err) => {
            setFatalError(err);
          }
        );
      })
      .catch((err) => {
        if (!cancelled) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      });

    return () => {
      cancelled = true;
      if (unsubscribeRecords) {
        unsubscribeRecords();
      }
    };
  }, [authReady, user]);

  const localRecords = useMemo(() => getLocalStoredRecords(), []);

  const unmergedLocalRecords = useMemo(() => {
    if (!user || !recordsLoaded || migrationDismissed) return [];
    const cloudIds = new Set(records.map((r) => r.id));
    if (records.length === 0) {
      return localRecords;
    }
    return localRecords.filter(
      (r) => !/^s\d+$/.test(r.id) && !cloudIds.has(r.id)
    );
  }, [user, recordsLoaded, migrationDismissed, records, localRecords]);

  const handleImportLocalRecords = async () => {
    if (!user || unmergedLocalRecords.length === 0) return;
    setMigratingLocal(true);
    try {
      await saveRecordsToCloud(user.uid, unmergedLocalRecords);
      try {
        localStorage.setItem(`meu-tanque-migrated-${user.uid}`, '1');
      } catch {
        // ignore storage errors
      }
      setMigrationDismissed(true);
      showToast(
        `${unmergedLocalRecords.length} registros enviados para sua conta Google.`,
        'success'
      );
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setMigratingLocal(false);
    }
  };

  const handleDismissLocalImport = () => {
    if (user) {
      try {
        localStorage.setItem(`meu-tanque-migrated-${user.uid}`, '1');
      } catch {
        // ignore
      }
    }
    setMigrationDismissed(true);
  };

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    setActiveForm(null);
    window.scrollTo({ top: 0 });
  };

  const handleOpenForm = (type: RecordType) => {
    setActiveTab('reg');
    setActiveForm(type);
    window.scrollTo({ top: 0 });
  };

  const handleAddRecords = async (newRecords: TankRecord[]) => {
    if (localMode && !user) {
      const current = loadTankState();
      const updated = [...newRecords, ...current.recs];
      saveTankState({ ...current, recs: updated });
      setRecords(updated);
      setActiveTab('hist');
      setActiveForm(null);
      window.scrollTo({ top: 0 });
      return;
    }
    if (!user) return;
    try {
      await saveRecordsToCloud(user.uid, newRecords);
      setActiveTab('hist');
      setActiveForm(null);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDeleteRecord = async (id: string) => {
    if (localMode && !user) {
      const current = loadTankState();
      const updated = current.recs.filter((r) => r.id !== id);
      saveTankState({ ...current, recs: updated });
      setRecords(updated);
      showToast('Registro excluído.', 'info');
      return;
    }
    if (!user) return;
    try {
      await deleteRecordFromCloud(user.uid, id);
      showToast('Registro excluído da nuvem.', 'info');
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleContinueLocal = () => {
    try {
      localStorage.setItem(LOCAL_MODE_KEY, '1');
    } catch {
      // ignore storage errors
    }
    const state = loadTankState();
    setRecords(state.recs);
    setRecordsLoaded(true);
    setLocalMode(true);
  };

  const handleSignOut = async () => {
    if (localMode && !user) {
      try {
        localStorage.removeItem(LOCAL_MODE_KEY);
      } catch {
        // ignore
      }
      setLocalMode(false);
      setRecords([]);
      setRecordsLoaded(false);
      setActiveTab('inicio');
      setActiveForm(null);
      return;
    }
    try {
      await signOut(auth);
      setActiveTab('inicio');
      setActiveForm(null);
    } catch {
      showToast('Não foi possível sair da conta.', 'error');
    }
  };

  if (!authReady) {
    return (
      <>
        <PWAUpdateBanner />
        <div className="min-h-screen flex items-center justify-center p-6 text-white">
          <div className="surface-dark rounded-[18px] px-6 py-5 text-sm text-[#b9b4d6]">
            Carregando Meu Tanque...
          </div>
        </div>
      </>
    );
  }

  if (!user && !localMode) {
    return (
      <>
        <PWAUpdateBanner />
        <AuthGate
          localRecordsCount={localRecords.length}
          onContinueLocal={handleContinueLocal}
        />
      </>
    );
  }

  const latestOdo = records
    .filter((r): r is FuelRecord => r.type === 'fuel')
    .reduce((max, r) => (r.odo > max ? r.odo : max), 0);

  return (
    <>
      <PWAUpdateBanner />
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      <AppShell
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onQuickRefuel={() => handleOpenForm('fuel')}
        onSignOut={handleSignOut}
        user={user}
        latestOdo={latestOdo > 0 ? latestOdo : undefined}
      >
        {!recordsLoaded ? (
          <div className="space-y-4">
            <div className="h-9 w-44 rounded-xl bg-white/10 animate-pulse" />
            <div className="h-40 rounded-[18px] bg-[#0b2038]/80 animate-pulse" />
            <div className="h-48 rounded-[18px] bg-white/10 animate-pulse" />
          </div>
        ) : (
          <>
            {activeTab === 'inicio' && (
              <HomeView
                records={records}
                user={user}
                pendingLocalCount={unmergedLocalRecords.length}
                migratingLocal={migratingLocal}
                onImportLocalRecords={handleImportLocalRecords}
                onDismissLocalImport={handleDismissLocalImport}
                onSignOut={handleSignOut}
                onOpenForm={(t) => handleOpenForm(t)}
                onDeleteRecord={handleDeleteRecord}
              />
            )}

            {activeTab === 'rel' && <ReportsView records={records} />}

            {activeTab === 'reg' && (
              <RegisterView
                records={records}
                activeForm={activeForm}
                onSelectForm={setActiveForm}
                onAddRecords={handleAddRecords}
                onShowToast={showToast}
              />
            )}

            {activeTab === 'hist' && (
              <HistoryView
                records={records}
                onDeleteRecord={handleDeleteRecord}
                onGoRegister={() => handleSelectTab('reg')}
              />
            )}

            {activeTab === 'comp' && <CompareView records={records} />}
          </>
        )}
      </AppShell>
    </>
  );
}
