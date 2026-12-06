import { useState } from 'react';
import { ReportPeriod, TankRecord } from '../types/fuel';
import {
  brl,
  buildReportSummary,
  calcFuelStats,
  ConsumptionPoint,
  dfmt,
  num,
} from '../utils/fuelMath';

interface ReportsViewProps {
  records: TankRecord[];
}

function ConsumptionChart({ series }: { series: ConsumptionPoint[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (series.length < 2) {
    return (
      <div className="py-7 px-2 text-center text-[13px] text-[#b9b4d6]">
        Registre pelo menos dois abastecimentos com tanque cheio para ver o
        gráfico.
      </div>
    );
  }

  const W = 680;
  const H = 220;
  const pl = 42;
  const pr = 16;
  const pt = 18;
  const pb = 30;

  const values = series.map((s) => s.kmpl);
  let minVal = Math.min(...values);
  let maxVal = Math.max(...values);
  if (maxVal - minVal < 1) {
    minVal -= 0.5;
    maxVal += 0.5;
  } else {
    const pad = (maxVal - minVal) * 0.1;
    minVal = Math.max(0, minVal - pad);
    maxVal += pad;
  }

  const getX = (i: number) =>
    pl + (i * (W - pl - pr)) / Math.max(1, series.length - 1);
  const getY = (v: number) =>
    pt + ((maxVal - v) / (maxVal - minVal)) * (H - pt - pb);

  const linePoints = series.map((p, i) => `${getX(i)},${getY(p.kmpl)}`).join(' ');
  const gridTicks = [0, 1, 2, 3].map(
    (k) => minVal + ((maxVal - minVal) * k) / 3
  );

  const hovered = activeIndex !== null ? series[activeIndex] : null;

  return (
    <div className="space-y-2">
      {hovered && (
        <div className="text-xs text-white font-num">
          {dfmt(hovered.date)} · {hovered.fuel} ·{' '}
          <strong className="text-[#3b82f6]">
            {num(hovered.kmpl, 1)} km/L
          </strong>{' '}
          · {num(hovered.odo, 0)} km
        </div>
      )}

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Gráfico de consumo em quilômetros por litro"
      >
        {gridTicks.map((tick, idx) => {
          const y = getY(tick);
          return (
            <g key={idx}>
              <line
                x1={pl}
                x2={W - pr}
                y1={y}
                y2={y}
                stroke="rgba(255, 255, 255, 0.15)"
              />
              <text
                x={pl - 8}
                y={y + 4}
                textAnchor="end"
                fill="#b9b4d6"
                fontSize="11"
              >
                {num(tick, 1)}
              </text>
            </g>
          );
        })}

        <polyline
          points={linePoints}
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {series.map((p, i) => {
          const cx = getX(i);
          const cy = getY(p.kmpl);
          const isSelected = activeIndex === i;
          return (
            <g
              key={`${p.date}-${p.odo}-${i}`}
              className="cursor-pointer"
              onMouseEnter={() => setActiveIndex(i)}
              onMouseLeave={() => setActiveIndex(null)}
              onClick={() => setActiveIndex(isSelected ? null : i)}
            >
              <circle cx={cx} cy={cy} r={14} fill="transparent" />
              <circle
                cx={cx}
                cy={cy}
                r={isSelected ? 6 : 4}
                fill="#ffffff"
                stroke="#3b82f6"
                strokeWidth="2"
              />
            </g>
          );
        })}

        <text x={pl} y={H - 6} fill="#b9b4d6" fontSize="11">
          {dfmt(series[0].date).slice(0, 5)}
        </text>
        <text x={W - pr} y={H - 6} textAnchor="end" fill="#b9b4d6" fontSize="11">
          {dfmt(series[series.length - 1].date).slice(0, 5)}
        </text>
      </svg>
    </div>
  );
}

function SpendDonut({
  fuelPercent,
  expensePercent,
}: {
  fuelPercent: number;
  expensePercent: number;
}) {
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const fuelStroke = (fuelPercent / 100) * circumference;
  const expenseStroke = (expensePercent / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center py-2">
      <div className="relative w-[170px] h-[170px]">
        <svg viewBox="0 0 168 168" className="w-full h-full -rotate-90">
          <circle
            cx="84"
            cy="84"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="28"
          />
          {fuelPercent > 0 && (
            <circle
              cx="84"
              cy="84"
              r={radius}
              fill="none"
              stroke="#3b82f6"
              strokeWidth="28"
              strokeDasharray={`${fuelStroke} ${circumference}`}
            />
          )}
          {expensePercent > 0 && (
            <circle
              cx="84"
              cy="84"
              r={radius}
              fill="none"
              stroke="#a78bfa"
              strokeWidth="28"
              strokeDasharray={`${expenseStroke} ${circumference}`}
              strokeDashoffset={-fuelStroke}
            />
          )}
        </svg>
      </div>

      <div className="mt-3 text-[13px] text-[#b9b4d6] font-num text-center flex items-center justify-center gap-4">
        <span>
          <span className="text-[#3b82f6]">●</span> Combustível{' '}
          {num(fuelPercent, 0)}%
        </span>
        <span>
          <span className="text-[#a78bfa]">●</span> Despesas{' '}
          {num(expensePercent, 0)}%
        </span>
      </div>
    </div>
  );
}

export function ReportsView({ records }: ReportsViewProps) {
  const [period, setPeriod] = useState<ReportPeriod>('mes');
  const [mes, setMes] = useState(() => new Date().toISOString().slice(0, 7));
  const [ano, setAno] = useState(() => String(new Date().getFullYear()));

  const stats = calcFuelStats(records);
  const summary = buildReportSummary(records, stats, period, mes, ano);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-[26px] sm:text-3xl font-bold tracking-tight text-white">
        Relatórios
      </h1>

      {/* Period Filter Row matching video */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as ReportPeriod)}
          aria-label="Selecionar tipo de período"
          className="w-full min-h-[48px] px-3.5 py-2.5 rounded-[12px] input-glass text-base focus:outline-none focus:border-[#f97316]"
        >
          <option value="todo" className="bg-[#14142e] text-white">
            Todo o período
          </option>
          <option value="mes" className="bg-[#14142e] text-white">
            Por mês
          </option>
          <option value="ano" className="bg-[#14142e] text-white">
            Por ano
          </option>
        </select>

        {period === 'mes' && (
          <input
            type="month"
            value={mes}
            onChange={(e) => setMes(e.target.value || mes)}
            aria-label="Selecionar mês"
            className="w-full min-h-[48px] px-3.5 py-2.5 rounded-[12px] input-glass font-num text-base focus:outline-none focus:border-[#f97316]"
          />
        )}

        {period === 'ano' && (
          <input
            type="number"
            value={ano}
            onChange={(e) => setAno(e.target.value || ano)}
            aria-label="Selecionar ano"
            className="w-full min-h-[48px] px-3.5 py-2.5 rounded-[12px] input-glass font-num text-base focus:outline-none focus:border-[#f97316]"
          />
        )}
      </div>

      {/* Top Row: Crimson Spend Total + Donut Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <section className="surface-crimson rounded-[18px] p-5 flex flex-col justify-center">
          <div className="text-[13px] text-[#b9b4d6]">
            Gasto total no período
          </div>
          <div className="font-num text-[32px] font-bold text-white mt-1">
            {brl(summary.totalSpend)}
          </div>
          {summary.totalIncome > 0 && (
            <div className="text-[13px] text-[#b9b4d6] font-num mt-2">
              Receitas: {brl(summary.totalIncome)} · Saldo:{' '}
              <span
                className={
                  summary.balance >= 0 ? 'text-[#34d399]' : 'text-red-300'
                }
              >
                {brl(summary.balance)}
              </span>
            </div>
          )}
        </section>

        {summary.totalSpend > 0 && (
          <section className="surface-glass rounded-[18px] p-4">
            <SpendDonut
              fuelPercent={summary.fuelPercent}
              expensePercent={summary.expensePercent}
            />
          </section>
        )}
      </div>

      {/* Expenses & Fuel Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section>
          <h2 className="font-display text-[19px] font-bold text-white mb-2.5">
            Relatório de despesas
          </h2>
          <div className="surface-dark rounded-[18px] p-5">
            <div className="text-[13px] text-[#b9b4d6]">
              Despesas com o veículo
            </div>
            <div className="font-num text-[32px] font-bold text-white mt-1">
              {brl(summary.totalExpenses)}
            </div>
          </div>
        </section>

        <section>
          <h2 className="font-display text-[19px] font-bold text-white mb-2.5">
            Relatório de combustível
          </h2>
          <div className="surface-dark rounded-[18px] p-5">
            <div className="text-[13px] text-[#b9b4d6]">
              Gasto com combustível
            </div>
            <div className="font-num text-[32px] font-bold text-white mt-1">
              {brl(summary.totalFuel)}
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-3 mt-4">
              <div>
                <div className="text-[13px] text-[#b9b4d6]">
                  Total de litros
                </div>
                <div className="font-num text-[17px] font-bold text-white">
                  {num(summary.totalLiters, 1)} L
                </div>
              </div>
              <div>
                <div className="text-[13px] text-[#b9b4d6]">Preço médio</div>
                <div className="font-num text-[17px] font-bold text-white">
                  {brl(summary.avgPricePerLiter)}
                </div>
              </div>
              <div>
                <div className="text-[13px] text-[#b9b4d6]">
                  Abastecimentos
                </div>
                <div className="font-num text-[17px] font-bold text-white">
                  {summary.fuelCount}
                </div>
              </div>
              <div>
                <div className="text-[13px] text-[#b9b4d6]">Km percorrido</div>
                <div className="font-num text-[17px] font-bold text-white">
                  {num(summary.kmDriven, 0)} km
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Consumption Chart & Cost per km */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section>
          <h2 className="font-display text-[19px] font-bold text-white mb-2.5">
            Consumo no período
          </h2>
          <div className="surface-glass rounded-[18px] p-4 sm:p-5">
            <ConsumptionChart series={summary.consumptionSeries} />
            {summary.avgKmPerLiter > 0 && (
              <div className="mt-2 text-[13px] text-[#b9b4d6] font-num">
                Média:{' '}
                <strong className="text-white">
                  {num(summary.avgKmPerLiter, 1)} km/L
                </strong>
              </div>
            )}
          </div>
        </section>

        <section>
          <h2 className="font-display text-[19px] font-bold text-white mb-2.5">
            Custo por km
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="surface-dark rounded-[18px] p-4 sm:p-5">
              <div className="text-[13px] text-[#b9b4d6]">
                Apenas combustível
              </div>
              <div className="font-num text-[26px] font-bold text-white mt-1">
                {summary.costPerKmFuelOnly !== null
                  ? brl(summary.costPerKmFuelOnly)
                  : '—'}
              </div>
            </div>
            <div className="surface-dark rounded-[18px] p-4 sm:p-5">
              <div className="text-[13px] text-[#b9b4d6]">
                Combustível + despesas
              </div>
              <div className="font-num text-[26px] font-bold text-white mt-1">
                {summary.costPerKmTotal !== null
                  ? brl(summary.costPerKmTotal)
                  : '—'}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
