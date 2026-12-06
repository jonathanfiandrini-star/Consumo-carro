import {
  ExpenseRecord,
  FuelComparisonSide,
  FuelRecord,
  FuelStat,
  IncomeRecord,
  ReportPeriod,
  TankRecord,
} from '../types/fuel';

export function brl(n: number | undefined | null): string {
  return (
    'R$ ' +
    Number(n || 0).toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

export function num(n: number | undefined | null, d: number): string {
  return Number(n || 0).toLocaleString('pt-BR', {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
}

export function dfmt(s: string): string {
  if (!s || !s.includes('-')) return s || '';
  const p = s.split('-');
  return `${p[2]}/${p[1]}/${p[0]}`;
}

export function todayIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(Date.now() - offset).toISOString().slice(0, 10);
}

export function localDateTimeIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(Date.now() - offset).toISOString().slice(0, 16);
}

export function calcFuelStats(recs: TankRecord[]): Record<string, FuelStat> {
  const fuelRecs = recs
    .filter((r): r is FuelRecord => r.type === 'fuel')
    .slice()
    .sort((a, b) => a.odo - b.odo);

  const out: Record<string, FuelStat> = {};
  const groups: FuelRecord[][] = [];

  fuelRecs.forEach((r, i) => {
    if (i > 0 && r.odo - fuelRecs[i - 1].odo <= 1) {
      groups[groups.length - 1].push(r);
    } else {
      groups.push([r]);
    }
  });

  const odoLeads = groups.map((g) => g[0].odo);

  groups.forEach((g, i) => {
    const odo = odoLeads[i];
    const totalLiters = g.reduce((s, r) => s + r.liters, 0);
    const totalCost = g.reduce((s, r) => s + r.total, 0);
    const grouped = g.length > 1;
    const km = i + 1 < groups.length ? odoLeads[i + 1] - odo : 0;

    if (km > 0 && totalLiters > 0) {
      g.forEach((r, j) => {
        const lastOdoInGroup = g[g.length - 1].odo;
        const rKm =
          j < g.length - 1
            ? lastOdoInGroup - r.odo
            : km - (lastOdoInGroup - g[0].odo);
        out[r.id] = {
          kmpl: km / totalLiters,
          ckm: totalCost / km,
          km: rKm,
          lit: r.liters,
          cost: r.total,
          grouped,
          lead: j === 0,
        };
      });
    } else {
      const lastOdoInGroup = g[g.length - 1].odo;
      g.forEach((r) => {
        out[r.id] = {
          grouped,
          km: lastOdoInGroup - r.odo,
        };
      });
    }
  });

  return out;
}

export function isRecordInPeriod(
  r: TankRecord,
  period: ReportPeriod,
  mes: string,
  ano: string
): boolean {
  if (period === 'todo') return true;
  if (period === 'mes') return r.date.slice(0, 7) === mes;
  return r.date.slice(0, 4) === ano;
}

export interface ConsumptionPoint {
  date: string;
  kmpl: number;
  fuel: string;
  odo: number;
}

export interface ReportSummary {
  totalFuel: number;
  totalExpenses: number;
  totalIncome: number;
  totalSpend: number;
  balance: number;
  fuelPercent: number;
  expensePercent: number;
  totalLiters: number;
  avgPricePerLiter: number;
  fuelCount: number;
  kmDriven: number;
  avgKmPerLiter: number;
  costPerKmFuelOnly: number | null;
  costPerKmTotal: number | null;
  consumptionSeries: ConsumptionPoint[];
}

export function buildReportSummary(
  recs: TankRecord[],
  stats: Record<string, FuelStat>,
  period: ReportPeriod,
  mes: string,
  ano: string
): ReportSummary {
  const filtered = recs.filter((r) => isRecordInPeriod(r, period, mes, ano));
  const fuels = filtered.filter((r): r is FuelRecord => r.type === 'fuel');
  const expenses = filtered.filter((r): r is ExpenseRecord => r.type === 'exp');
  const incomes = filtered.filter((r): r is IncomeRecord => r.type === 'inc');

  const totalFuel = fuels.reduce((s, r) => s + r.total, 0);
  const totalExpenses = expenses.reduce((s, r) => s + r.total, 0);
  const totalIncome = incomes.reduce((s, r) => s + r.total, 0);
  const totalLiters = fuels.reduce((s, r) => s + r.liters, 0);

  let kmDriven = 0;
  let ckmCost = 0;
  const consumptionSeries: ConsumptionPoint[] = [];

  fuels.forEach((r) => {
    const s = stats[r.id];
    if (s && !s.kmpl) {
      kmDriven += s.km || 0;
    }
    if (s && s.kmpl) {
      kmDriven += s.km;
      ckmCost += (s.ckm || 0) * s.km;
      consumptionSeries.push({
        date: r.date,
        kmpl: s.kmpl,
        fuel: r.fuel,
        odo: r.odo,
      });
    }
  });

  consumptionSeries.sort((a, b) =>
    a.date < b.date ? -1 : a.date > b.date ? 1 : a.odo - b.odo
  );

  const avgKmPerLiter = consumptionSeries.length
    ? consumptionSeries.reduce((s, p) => s + p.kmpl, 0) /
      consumptionSeries.length
    : 0;

  const totalSpend = totalFuel + totalExpenses;
  const fuelPercent = totalSpend > 0 ? (totalFuel / totalSpend) * 100 : 0;

  return {
    totalFuel,
    totalExpenses,
    totalIncome,
    totalSpend,
    balance: totalIncome - totalSpend,
    fuelPercent,
    expensePercent: totalSpend > 0 ? 100 - fuelPercent : 0,
    totalLiters,
    avgPricePerLiter: fuels.length
      ? fuels.reduce((s, r) => s + r.price, 0) / fuels.length
      : 0,
    fuelCount: fuels.length,
    kmDriven,
    avgKmPerLiter,
    costPerKmFuelOnly: kmDriven > 0 ? ckmCost / kmDriven : null,
    costPerKmTotal: kmDriven > 0 ? (ckmCost + totalExpenses) / kmDriven : null,
    consumptionSeries,
  };
}

export interface ComparisonSummary {
  ethanol: FuelComparisonSide;
  gasoline: FuelComparisonSide;
  bothAvailable: boolean;
  winner: 'Etanol' | 'Gasolina' | null;
  savingsPerKm: number;
  savingsPercent: number;
  savingsPer100Km: number;
  ethanolYieldRatioPercent: number | null;
}

export function buildFuelComparison(
  recs: TankRecord[],
  stats: Record<string, FuelStat>
): ComparisonSummary {
  const fuels = recs
    .filter((r): r is FuelRecord => r.type === 'fuel')
    .slice()
    .sort((a, b) => a.odo - b.odo);

  const e = { km: 0, liters: 0, cost: 0, count: 0 };
  const g = { km: 0, liters: 0, cost: 0, count: 0 };

  fuels.forEach((r) => {
    const s = stats[r.id];
    if (!s || !s.kmpl) return;
    const km = s.kmpl * r.liters;
    if (r.fuel === 'Etanol') {
      e.km += km;
      e.liters += r.liters;
      e.cost += r.total;
      e.count += 1;
    } else if (r.fuel.indexOf('Gasolina') === 0) {
      g.km += km;
      g.liters += r.liters;
      g.cost += r.total;
      g.count += 1;
    }
  });

  const makeSide = (
    name: 'Etanol' | 'Gasolina',
    color: string,
    raw: typeof e
  ): FuelComparisonSide => ({
    name,
    color,
    km: raw.km,
    liters: raw.liters,
    cost: raw.cost,
    count: raw.count,
    costPerKm: raw.km > 0 ? raw.cost / raw.km : 0,
    avgKmPerLiter: raw.liters > 0 ? raw.km / raw.liters : 0,
    avgPricePerLiter: raw.liters > 0 ? raw.cost / raw.liters : 0,
  });

  const ethanol = makeSide('Etanol', '#10b981', e);
  const gasoline = makeSide('Gasolina', '#f97316', g);
  const bothAvailable = ethanol.count > 0 && gasoline.count > 0;

  let winner: 'Etanol' | 'Gasolina' | null = null;
  let savingsPerKm = 0;
  let savingsPercent = 0;
  let savingsPer100Km = 0;
  let ethanolYieldRatioPercent: number | null = null;

  if (bothAvailable) {
    const mx = Math.max(ethanol.costPerKm, gasoline.costPerKm);
    winner = ethanol.costPerKm <= gasoline.costPerKm ? 'Etanol' : 'Gasolina';
    savingsPerKm = Math.abs(ethanol.costPerKm - gasoline.costPerKm);
    savingsPercent = mx > 0 ? (savingsPerKm / mx) * 100 : 0;
    savingsPer100Km = savingsPerKm * 100;
    ethanolYieldRatioPercent =
      gasoline.avgKmPerLiter > 0
        ? (ethanol.avgKmPerLiter / gasoline.avgKmPerLiter) * 100
        : null;
  }

  return {
    ethanol,
    gasoline,
    bothAvailable,
    winner,
    savingsPerKm,
    savingsPercent,
    savingsPer100Km,
    ethanolYieldRatioPercent,
  };
}
