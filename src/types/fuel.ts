export type FuelType =
  | 'Etanol'
  | 'Gasolina comum'
  | 'Gasolina aditivada'
  | 'Diesel'
  | 'GNV';

export type RecordType = 'fuel' | 'exp' | 'inc' | 'rem';

export type TabId = 'inicio' | 'rel' | 'reg' | 'hist' | 'comp';

export type ReportPeriod = 'todo' | 'mes' | 'ano';

export interface BaseRecord {
  id: string;
  type: RecordType;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm or ''
}

export interface FuelRecord extends BaseRecord {
  type: 'fuel';
  fuel: FuelType | string;
  price: number;
  total: number;
  liters: number;
  odo: number;
  full: boolean;
  station: string;
}

export interface ExpenseRecord extends BaseRecord {
  type: 'exp';
  title: string;
  total: number;
}

export interface IncomeRecord extends BaseRecord {
  type: 'inc';
  title: string;
  total: number;
}

export interface ReminderRecord extends BaseRecord {
  type: 'rem';
  title: string;
  odo: number;
}

export type TankRecord =
  | FuelRecord
  | ExpenseRecord
  | IncomeRecord
  | ReminderRecord;

export interface TankState {
  recs: TankRecord[];
  seeded?: boolean;
  fix1?: boolean;
  fix2?: boolean;
}

export interface FuelStat {
  kmpl?: number;
  ckm?: number;
  km: number;
  lit?: number;
  cost?: number;
  grouped: boolean;
  lead?: boolean;
}

export interface FuelComparisonSide {
  name: 'Etanol' | 'Gasolina';
  color: string;
  km: number;
  liters: number;
  cost: number;
  count: number;
  costPerKm: number;
  avgKmPerLiter: number;
  avgPricePerLiter: number;
}
