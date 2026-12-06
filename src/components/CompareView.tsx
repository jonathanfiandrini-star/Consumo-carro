import { TankRecord } from '../types/fuel';
import {
  brl,
  buildFuelComparison,
  calcFuelStats,
  num,
} from '../utils/fuelMath';

interface CompareViewProps {
  records: TankRecord[];
}

export function CompareView({ records }: CompareViewProps) {
  const stats = calcFuelStats(records);
  const comp = buildFuelComparison(records, stats);

  const sides = [comp.ethanol, comp.gasoline];
  const maxCost = Math.max(comp.ethanol.costPerKm, comp.gasoline.costPerKm);

  return (
    <div className="space-y-4">
      <h1 className="font-display text-[26px] sm:text-3xl font-bold tracking-tight text-white">
        Etanol x Gasolina
      </h1>

      {/* Side-by-side comparison cards (#0b2038 matching video) */}
      <div className="grid grid-cols-2 gap-3">
        {sides.map((side) => (
          <section key={side.name} className="surface-dark rounded-[18px] p-4 sm:p-5">
            <div className="text-[13px] text-[#b9b4d6] flex items-center gap-1.5">
              <span style={{ color: side.color }}>●</span>
              <span>{side.name}</span>
            </div>

            {side.count > 0 ? (
              <>
                <div className="font-num text-[26px] sm:text-[30px] font-bold text-white mt-1">
                  {brl(side.costPerKm)}
                </div>
                <div className="text-[13px] text-[#b9b4d6]">por km</div>

                <div className="space-y-3 mt-3">
                  <div>
                    <div className="text-[13px] text-[#b9b4d6]">
                      Consumo médio
                    </div>
                    <div className="font-num text-[17px] font-bold text-white">
                      {num(side.avgKmPerLiter, 1)} km/L
                    </div>
                  </div>
                  <div>
                    <div className="text-[13px] text-[#b9b4d6]">
                      Preço médio/L
                    </div>
                    <div className="font-num text-[17px] font-bold text-white">
                      {brl(side.avgPricePerLiter)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[13px] text-[#b9b4d6]">Rodado</div>
                    <div className="font-num text-[17px] font-bold text-white">
                      {num(side.km, 0)} km
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="font-num text-[26px] font-bold text-white mt-1">
                  —
                </div>
                <div className="text-[13px] text-[#b9b4d6] mt-1.5">
                  Sem abastecimentos
                </div>
              </>
            )}
          </section>
        ))}
      </div>

      {/* Winner & Yield Ratio */}
      {comp.bothAvailable ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="surface-glass rounded-[18px] p-4 sm:p-5">
            <h2 className="font-display text-[18px] font-bold text-white">
              {comp.winner} está mais barato por km
            </h2>
            <p className="text-[13px] text-[#b9b4d6] mt-1.5 leading-relaxed">
              Economia de{' '}
              <span className="font-num">{brl(comp.savingsPerKm)}</span> por km (
              {num(comp.savingsPercent, 0)}%), ou{' '}
              <span className="font-num">{brl(comp.savingsPer100Km)}</span> a
              cada 100 km.
            </p>

            <div className="mt-3.5 space-y-3.5">
              {sides.map((side) => {
                const widthPct =
                  maxCost > 0 ? (side.costPerKm / maxCost) * 100 : 0;
                return (
                  <div key={side.name}>
                    <div className="flex items-center justify-between text-[13px] text-[#b9b4d6] mb-1">
                      <span>{side.name}</span>
                      <span className="font-num">
                        {brl(side.costPerKm)}/km
                      </span>
                    </div>
                    <div className="h-3 rounded-full bg-white/12 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: side.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="surface-glass rounded-[18px] p-4 sm:p-5 flex flex-col justify-center">
            <div className="text-[13px] text-[#b9b4d6]">
              Rendimento do etanol em relação à gasolina
            </div>
            <div className="font-num text-[32px] font-bold text-white mt-1">
              {comp.ethanolYieldRatioPercent !== null
                ? `${num(comp.ethanolYieldRatioPercent, 0)}%`
                : '—'}
            </div>
            <p className="text-[13px] text-[#b9b4d6] mt-1.5 leading-relaxed">
              Com esse rendimento, o etanol compensa quando custa até{' '}
              {comp.ethanolYieldRatioPercent !== null
                ? `${num(comp.ethanolYieldRatioPercent, 0)}%`
                : '—'}{' '}
              do preço da gasolina (a calculadora flex usa 70%).
            </p>
          </section>
        </div>
      ) : (
        <section className="surface-glass rounded-[18px] p-7 text-center text-[13px] text-[#b9b4d6]">
          Para comparar, registre abastecimentos de etanol e de gasolina. O
          último abastecimento só entra na conta depois do próximo registro.
        </section>
      )}

      {/* Methodology Note */}
      <p className="text-[13px] text-[#b9b4d6] leading-relaxed px-1">
        Usa todo o histórico. Os km de cada abastecimento são os rodados até o
        abastecimento seguinte, então o último fica de fora até o próximo
        registro. Abastecimentos com até 1 km de diferença no hodômetro formam
        um único abastecimento misto; os km rodados são divididos entre etanol e
        gasolina na proporção dos litros. Gasolina comum e aditivada entram
        juntas.
      </p>
    </div>
  );
}
