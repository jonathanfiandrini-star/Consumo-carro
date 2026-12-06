import { useState } from 'react';
import {
  Activity,
  Bell,
  DollarSign,
  Droplet,
  Fuel,
  Gauge,
  Navigation,
  Search,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { RecordType, TankRecord } from '../types/fuel';
import { brl, calcFuelStats, dfmt, num } from '../utils/fuelMath';

interface HistoryViewProps {
  records: TankRecord[];
  onDeleteRecord: (id: string) => void;
  onGoRegister: () => void;
}

type FilterType = 'all' | RecordType;

const FILTERS: Array<{ id: FilterType; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'fuel', label: 'Abastecimentos' },
  { id: 'exp', label: 'Despesas' },
  { id: 'inc', label: 'Receitas' },
  { id: 'rem', label: 'Lembretes' },
];

const MONTHS_FULL = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const MONTHS_SHORT = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

function getMonthHeader(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length < 2) return dateStr;
  const year = parts[0];
  const monthIdx = parseInt(parts[1], 10) - 1;
  return `${MONTHS_FULL[monthIdx] || parts[1]} ${year}`;
}

function getDayAndMonthShort(dateStr: string): { day: string; month: string } {
  const parts = dateStr.split('-');
  if (parts.length < 3) return { day: dateStr, month: '' };
  const day = String(parseInt(parts[2], 10));
  const monthIdx = parseInt(parts[1], 10) - 1;
  return { day, month: MONTHS_SHORT[monthIdx] || parts[1] };
}

export function HistoryView({
  records,
  onDeleteRecord,
  onGoRegister,
}: HistoryViewProps) {
  const [filter, setFilter] = useState<FilterType>('all');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const stats = calcFuelStats(records);

  const sorted = records.slice().sort((a, b) => {
    if (a.date < b.date) return 1;
    if (a.date > b.date) return -1;
    const odoA = 'odo' in a ? a.odo : 0;
    const odoB = 'odo' in b ? b.odo : 0;
    return odoB - odoA;
  });

  const normalizedQuery = query.trim().toLowerCase();
  const visibleRecords = sorted.filter((r) => {
    if (filter !== 'all' && r.type !== filter) return false;
    if (!normalizedQuery) return true;
    const text =
      r.type === 'fuel'
        ? `${r.fuel} ${r.station} ${dfmt(r.date)}`
        : `${r.title} ${dfmt(r.date)}`;
    return text.toLowerCase().includes(normalizedQuery);
  });

  const handleDeleteClick = (id: string) => {
    if (confirmId === id) {
      onDeleteRecord(id);
      setConfirmId(null);
    } else {
      setConfirmId(id);
    }
  };

  const groups: Array<{ monthKey: string; label: string; items: TankRecord[] }> =
    [];
  visibleRecords.forEach((rec) => {
    const key = rec.date.slice(0, 7);
    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup.monthKey === key) {
      lastGroup.items.push(rec);
    } else {
      groups.push({
        monthKey: key,
        label: getMonthHeader(rec.date),
        items: [rec],
      });
    }
  });

  return (
    <div className="max-w-2xl space-y-5">
      {/* Compact Header with unobtrusive search toggle */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-[26px] sm:text-3xl font-bold tracking-tight text-white">
          Histórico
        </h1>
        <button
          type="button"
          onClick={() => {
            if (searchOpen) {
              setQuery('');
              setSearchOpen(false);
            } else {
              setSearchOpen(true);
            }
          }}
          aria-label={searchOpen ? 'Fechar busca' : 'Buscar no histórico'}
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#b9b4d6] hover:text-white hover:bg-white/10 transition-colors"
        >
          {searchOpen ? (
            <X className="w-5 h-5" />
          ) : (
            <Search className="w-5 h-5" />
          )}
        </button>
      </div>

      {searchOpen && (
        <div className="relative">
          <Search className="w-4 h-4 text-[#b9b4d6] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            autoFocus
            placeholder="Buscar posto, combustível ou descrição..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-[14px] input-glass text-sm focus:outline-none focus:border-[#f97316]"
          />
        </div>
      )}

      {/* Clean horizontal text filter strip */}
      <div
        role="tablist"
        aria-label="Filtrar histórico por categoria"
        className="flex items-center gap-4 overflow-x-auto pb-1 border-b border-white/10"
      >
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f.id)}
              className={`min-h-[36px] pb-2 text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 border-b-2 -mb-[5px] ${
                active
                  ? 'text-white border-[#f97316]'
                  : 'text-[#b9b4d6] border-transparent hover:text-white'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {records.length === 0 ? (
        <div className="rounded-[20px] bg-white/[0.08] border border-white/12 p-10 text-center">
          <p className="text-[#b9b4d6] text-sm">
            Nada registrado ainda. Comece por um abastecimento.
          </p>
          <button
            type="button"
            onClick={onGoRegister}
            className="mt-4 min-h-[44px] px-5 py-2.5 rounded-[14px] btn-primary-grad text-sm font-bold"
          >
            Novo registro
          </button>
        </div>
      ) : visibleRecords.length === 0 ? (
        <div className="rounded-[20px] bg-white/[0.08] border border-white/12 p-8 text-center text-sm text-[#b9b4d6]">
          Nenhum registro encontrado para este filtro.
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <section key={group.monthKey} className="space-y-3.5">
              <h2 className="font-display text-[16px] font-semibold text-white/95">
                {group.label}
              </h2>

              <div className="space-y-4">
                {group.items.map((r) => {
                  const stat = r.type === 'fuel' ? stats[r.id] : undefined;
                  const heading = r.type === 'fuel' ? r.fuel : r.title;
                  const { day, month } = getDayAndMonthShort(r.date);

                  const typeDescriptor =
                    r.type === 'inc'
                      ? 'Receita'
                      : r.type === 'exp'
                      ? 'Despesa'
                      : r.type === 'rem'
                      ? 'Lembrete'
                      : stat?.grouped
                      ? 'Agrupado'
                      : null;

                  const TimelineIcon =
                    r.type === 'fuel'
                      ? Fuel
                      : r.type === 'exp'
                      ? Wallet
                      : r.type === 'inc'
                      ? TrendingUp
                      : Bell;

                  const iconStyle =
                    r.type === 'fuel'
                      ? 'bg-[#f97316]/18 border-[#f97316]/40 text-[#f97316]'
                      : r.type === 'inc'
                      ? 'bg-[#34d399]/18 border-[#34d399]/40 text-[#34d399]'
                      : r.type === 'exp'
                      ? 'bg-[#a78bfa]/18 border-[#a78bfa]/40 text-[#a78bfa]'
                      : 'bg-[#fbbf24]/18 border-[#fbbf24]/40 text-[#fbbf24]';

                  const showGroupedPendingNote =
                    r.type === 'fuel' &&
                    !stat?.kmpl &&
                    stat?.grouped &&
                    stat.km === 0;

                  const showIncompleteNote =
                    r.type === 'fuel' && !stat?.kmpl && !showGroupedPendingNote;

                  const showGroupedCycleNote =
                    r.type === 'fuel' &&
                    Boolean(stat?.kmpl) &&
                    Boolean(stat?.grouped) &&
                    Boolean(stat?.lead);

                  const starSuffix = showGroupedCycleNote ? '*' : '';

                  return (
                    <div key={r.id} className="flex items-start gap-3">
                      {/* Left Date Column matching video (circle icon + day + month, no vertical line) */}
                      <div className="w-10 shrink-0 flex flex-col items-center pt-1.5 select-none">
                        <div
                          className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 ${iconStyle}`}
                        >
                          <TimelineIcon className="w-4 h-4" />
                        </div>
                        <div className="font-num text-[14px] font-semibold text-[#e2dff5] leading-tight mt-2">
                          {day}
                        </div>
                        <div className="text-[12px] text-[#b9b4d6] leading-tight">
                          {month}
                        </div>
                      </div>

                      {/* Right Translucent Card */}
                      <article className="flex-1 min-w-0 rounded-[20px] bg-white/[0.09] border border-white/[0.12] px-4 py-4 sm:px-5 sm:py-4.5 space-y-4">
                        {/* Card Title & Sub-descriptor */}
                        <div>
                          <h3 className="font-display text-[18px] font-semibold text-white truncate">
                            {heading}
                          </h3>
                          {(typeDescriptor ||
                            r.time ||
                            (r.type === 'fuel' && r.station)) && (
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs mt-1">
                              {typeDescriptor && (
                                <span
                                  className={
                                    r.type === 'inc'
                                      ? 'text-[#34d399] font-medium'
                                      : r.type === 'exp'
                                      ? 'text-[#a78bfa] font-medium'
                                      : r.type === 'rem'
                                      ? 'text-[#fbbf24] font-medium'
                                      : 'text-[#d8d3f2] font-medium'
                                  }
                                >
                                  {typeDescriptor}
                                </span>
                              )}
                              {r.time && (
                                <>
                                  {typeDescriptor && (
                                    <span className="text-[#b9b4d6]">·</span>
                                  )}
                                  <span className="text-[#b9b4d6] font-num">
                                    {r.time}
                                  </span>
                                </>
                              )}
                              {r.type === 'fuel' && r.station && (
                                <>
                                  {(typeDescriptor || r.time) && (
                                    <span className="text-[#b9b4d6]">·</span>
                                  )}
                                  <span className="text-[#b9b4d6] truncate">
                                    {r.station}
                                  </span>
                                </>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Fuel Metric Grid */}
                        {r.type === 'fuel' && (
                          <>
                            <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
                              <div className="flex items-start gap-2">
                                <DollarSign className="w-4 h-4 text-[#34d399] shrink-0 mt-0.5" />
                                <div className="min-w-0">
                                  <div className="text-[12px] text-[#b9b4d6]">
                                    Preço/L
                                  </div>
                                  <div className="font-num text-[16px] font-semibold text-white mt-0.5">
                                    {brl(r.price)}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-start gap-2">
                                <Droplet className="w-4 h-4 text-[#38bdf8] shrink-0 mt-0.5" />
                                <div className="min-w-0">
                                  <div className="text-[12px] text-[#b9b4d6]">
                                    Litros
                                  </div>
                                  <div className="font-num text-[16px] font-semibold text-white mt-0.5">
                                    {num(r.liters, 1)} L
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-start gap-2">
                                <Gauge className="w-4 h-4 text-[#b9b4d6] shrink-0 mt-0.5" />
                                <div className="min-w-0">
                                  <div className="text-[12px] text-[#b9b4d6]">
                                    Hodômetro
                                  </div>
                                  <div className="font-num text-[16px] font-semibold text-white mt-0.5">
                                    {r.odo} km
                                  </div>
                                </div>
                              </div>

                              {stat && stat.km > 0 && (
                                <div className="flex items-start gap-2">
                                  <Activity className="w-4 h-4 text-[#fbbf24] shrink-0 mt-0.5" />
                                  <div className="min-w-0">
                                    <div className="text-[12px] text-[#b9b4d6]">
                                      Km percorrido
                                    </div>
                                    <div className="font-num text-[16px] font-semibold text-white mt-0.5">
                                      {num(stat.km, 0)} km
                                    </div>
                                  </div>
                                </div>
                              )}

                              <div className="flex items-start gap-2">
                                <TrendingUp className="w-4 h-4 text-[#a78bfa] shrink-0 mt-0.5" />
                                <div className="min-w-0">
                                  <div className="text-[12px] text-[#b9b4d6]">
                                    Consumo
                                  </div>
                                  <div className="font-num text-[16px] font-semibold text-white mt-0.5">
                                    {stat?.kmpl
                                      ? `${num(stat.kmpl, 1)} km/L${starSuffix}`
                                      : showGroupedPendingNote
                                      ? 'Incompleto*'
                                      : 'Incompleto'}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-start gap-2">
                                <Navigation className="w-4 h-4 text-[#34d399] shrink-0 mt-0.5" />
                                <div className="min-w-0">
                                  <div className="text-[12px] text-[#b9b4d6]">
                                    Custo/Km
                                  </div>
                                  <div className="font-num text-[16px] font-semibold text-white mt-0.5">
                                    {stat?.ckm
                                      ? `${brl(stat.ckm)}${starSuffix}`
                                      : showGroupedPendingNote
                                      ? 'Incompleto*'
                                      : 'Incompleto'}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {showGroupedPendingNote && (
                              <p className="text-[12px] text-[#b9b4d6] leading-snug">
                                * Abastecimento agrupado com o anterior. Cálculo
                                pendente até o próximo abastecimento.
                              </p>
                            )}

                            {showIncompleteNote && !stat?.grouped && (
                              <p className="text-[12px] text-[#b9b4d6] leading-snug">
                                * Aguardando o próximo abastecimento para saber
                                quantos km foram rodados com este combustível.
                              </p>
                            )}

                            {showGroupedCycleNote && (
                              <p className="text-[12px] text-[#b9b4d6] leading-snug">
                                * Média do ciclo agrupado com abastecimento
                                anterior.
                              </p>
                            )}
                          </>
                        )}

                        {r.type === 'rem' && (
                          <div className="text-[13px] text-[#b9b4d6] font-num">
                            {r.odo ? `Aos ${r.odo} km` : 'Na data indicada'}
                          </div>
                        )}

                        {/* Card Footer (clean spacing, no divider line) */}
                        <div className="flex items-center justify-between gap-3 pt-1">
                          {r.type !== 'rem' ? (
                            <div className="text-[13px] text-[#b9b4d6]">
                              Total{' '}
                              <span
                                className={`font-num text-[19px] font-semibold ml-1.5 ${
                                  r.type === 'inc'
                                    ? 'text-[#34d399]'
                                    : 'text-white'
                                }`}
                              >
                                {brl(r.total)}
                              </span>
                            </div>
                          ) : (
                            <div className="text-xs text-[#b9b4d6]">
                              Lembrete ativo
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDeleteClick(r.id)}
                            aria-label={
                              confirmId === r.id
                                ? `Confirmar exclusão de ${heading}`
                                : `Excluir ${heading}`
                            }
                            className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
                              confirmId === r.id
                                ? 'bg-red-500/30 text-white'
                                : 'text-[#b9b4d6] hover:text-white hover:bg-white/10'
                            }`}
                          >
                            {confirmId === r.id ? (
                              'Confirmar?'
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </article>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
