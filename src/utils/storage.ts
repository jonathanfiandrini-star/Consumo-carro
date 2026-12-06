import { FuelRecord, TankState } from '../types/fuel';

const STORAGE_KEY = 'meu-tanque-v1';

const SEED_DATA: Array<[string, string, number, number, number, number]> = [
  ['2026-12-04', 'Etanol', 4.87, 10.3, 8725, 50],
  ['2026-12-04', 'Gasolina comum', 6.47, 15.5, 8724, 100],
  ['2026-12-02', 'Etanol', 5.29, 9.4, 8584, 50],
  ['2026-11-28', 'Gasolina comum', 6.79, 14.7, 8456, 100],
  ['2026-11-17', 'Gasolina comum', 6.37, 31.4, 8146, 200],
  ['2026-11-09', 'Etanol', 4.67, 32.1, 7886, 150],
  ['2026-11-03', 'Gasolina comum', 4.67, 10.7, 7619, 50],
  ['2026-11-03', 'Gasolina comum', 6.47, 15.5, 7618, 100],
  ['2026-10-29', 'Gasolina comum', 4.77, 10.5, 7309, 50],
  ['2026-10-29', 'Gasolina comum', 6.37, 15.7, 7308, 100],
  ['2026-10-20', 'Gasolina comum', 4.57, 4.4, 7082, 20],
  ['2026-10-20', 'Gasolina comum', 6.37, 15.7, 7081, 100],
  ['2026-10-10', 'Gasolina comum', 4.57, 10.9, 6684, 50],
  ['2026-10-10', 'Gasolina comum', 6.37, 15.7, 6683, 100],
  ['2026-10-06', 'Gasolina comum', 6.37, 11.0, 6567, 70],
  ['2026-10-06', 'Etanol', 4.57, 6.6, 6566, 30],
  ['2026-10-01', 'Gasolina comum', 6.47, 15.5, 6425, 100],
  ['2026-09-25', 'Etanol', 4.67, 21.4, 6246, 100],
  ['2026-09-17', 'Etanol', 4.67, 21.4, 6017, 100],
  ['2026-09-12', 'Gasolina comum', 6.37, 15.7, 5867, 100],
];

function createSeedState(): TankState {
  const recs: FuelRecord[] = SEED_DATA.map((a, i) => ({
    id: `s${i}`,
    type: 'fuel',
    date: a[0],
    time: '',
    fuel: a[1],
    price: a[2],
    liters: a[3],
    odo: a[4],
    total: a[5],
    full: true,
    station: '',
  }));
  const state: TankState = { recs, seeded: true, fix1: false, fix2: false };
  return applyMigrations(state);
}

function applyMigrations(state: TankState): TankState {
  let changed = false;
  const recs = state.recs.map((r) => ({ ...r }));

  if (!state.fix1) {
    recs.forEach((r) => {
      if (r.type === 'fuel' && ['s6', 's8', 's10', 's12'].includes(r.id)) {
        r.fuel = 'Etanol';
      }
    });
    state.fix1 = true;
    changed = true;
  }

  if (!state.fix2) {
    recs.forEach((r) => {
      if (r.type === 'fuel' && /^s\d+$/.test(r.id) && r.price > 0) {
        r.liters = r.total / r.price;
      }
    });
    state.fix2 = true;
    changed = true;
  }

  const next = { ...state, recs };
  if (changed) {
    saveTankState(next);
  }
  return next;
}

export function loadTankState(): TankState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as TankState;
      if (parsed && Array.isArray(parsed.recs)) {
        if (!parsed.seeded) {
          const seeded = createSeedState();
          saveTankState(seeded);
          return seeded;
        }
        return applyMigrations(parsed);
      }
    }
  } catch {
    // Fallback to initial seed data if localStorage is unavailable or malformed
  }
  const initial = createSeedState();
  saveTankState(initial);
  return initial;
}

export function saveTankState(state: TankState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or storage restriction errors silently
  }
}

export function resetToDemoSeed(): TankState {
  const initial = createSeedState();
  saveTankState(initial);
  return initial;
}
