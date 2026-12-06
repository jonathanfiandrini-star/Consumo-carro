import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Fuel,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { FuelRecord, FuelType, RecordType, TankRecord } from '../types/fuel';
import { localDateTimeIso, num, todayIso } from '../utils/fuelMath';

interface RegisterViewProps {
  records: TankRecord[];
  activeForm: RecordType | null;
  onSelectForm: (form: RecordType | null) => void;
  onAddRecords: (newRecords: TankRecord[]) => Promise<void>;
  onShowToast: (text: string, tone?: 'error' | 'info' | 'success') => void;
}

const FUEL_OPTIONS: FuelType[] = [
  'Etanol',
  'Gasolina comum',
  'Gasolina aditivada',
  'Diesel',
  'GNV',
];

const MIX_SECOND_FUEL_OPTIONS: FuelType[] = [
  'Gasolina comum',
  'Gasolina aditivada',
  'Etanol',
];

export function RegisterView({
  records,
  activeForm,
  onSelectForm,
  onAddRecords,
  onShowToast,
}: RegisterViewProps) {
  const lastFuel = records
    .filter((r): r is FuelRecord => r.type === 'fuel')
    .slice()
    .sort((a, b) => b.odo - a.odo)[0];

  const [dateTime, setDateTime] = useState(localDateTimeIso);
  const [fuel, setFuel] = useState<FuelType>('Etanol');
  const [price, setPrice] = useState('');
  const [total, setTotal] = useState('');
  const [isMixed, setIsMixed] = useState(false);
  const [fuel2, setFuel2] = useState<FuelType>('Gasolina comum');
  const [price2, setPrice2] = useState('');
  const [total2, setTotal2] = useState('');
  const [odo, setOdo] = useState('');
  const [station, setStation] = useState('');

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [simpleDate, setSimpleDate] = useState(todayIso);
  const [remOdo, setRemOdo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetForms = () => {
    setDateTime(localDateTimeIso());
    setFuel('Etanol');
    setPrice('');
    setTotal('');
    setIsMixed(false);
    setFuel2('Gasolina comum');
    setPrice2('');
    setTotal2('');
    setOdo('');
    setStation('');
    setTitle('');
    setAmount('');
    setSimpleDate(todayIso());
    setRemOdo('');
  };

  const p1 = parseFloat(price) || 0;
  const t1 = parseFloat(total) || 0;
  const liters1 = p1 > 0 && t1 > 0 ? t1 / p1 : 0;

  const p2 = parseFloat(price2) || 0;
  const t2 = parseFloat(total2) || 0;
  const liters2 = p2 > 0 && t2 > 0 ? t2 / p2 : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeForm || submitting) return;

    const baseId = `r${Date.now()}`;

    if (activeForm === 'fuel') {
      const odoVal = parseInt(odo, 10);
      if (!(p1 > 0 && t1 > 0 && odoVal > 0)) {
        onShowToast(
          'Preencha preço por litro, valor total e hodômetro.',
          'error'
        );
        return;
      }

      const datePart = (dateTime || todayIso()).slice(0, 10);
      const timePart = (dateTime || '').slice(11, 16);
      const stationClean = station.trim();

      const primaryRecord: FuelRecord = {
        id: baseId,
        type: 'fuel',
        date: datePart,
        time: timePart,
        fuel,
        price: p1,
        total: t1,
        liters: t1 / p1,
        odo: odoVal,
        full: true,
        station: stationClean,
      };

      setSubmitting(true);
      try {
        if (isMixed) {
          if (!(p2 > 0 && t2 > 0)) {
            onShowToast(
              'Preencha preço por litro e valor total do segundo combustível.',
              'error'
            );
            return;
          }
          const isEtanol1 = fuel === 'Etanol';
          const isEtanol2 = fuel2 === 'Etanol';
          if (isEtanol1 === isEtanol2) {
            onShowToast(
              'Escolha um etanol e uma gasolina para o abastecimento misto.',
              'error'
            );
            return;
          }

          const secondaryRecord: FuelRecord = {
            id: `${baseId}b`,
            type: 'fuel',
            date: datePart,
            time: timePart,
            fuel: fuel2,
            price: p2,
            total: t2,
            liters: t2 / p2,
            odo: odoVal,
            full: true,
            station: stationClean,
          };

          await onAddRecords([secondaryRecord, primaryRecord]);
        } else {
          await onAddRecords([primaryRecord]);
        }

        resetForms();
        onShowToast('Abastecimento registrado com sucesso.', 'success');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (activeForm === 'rem') {
      const cleanTitle = title.trim();
      if (!cleanTitle) {
        onShowToast('Informe o lembrete.', 'error');
        return;
      }
      setSubmitting(true);
      try {
        await onAddRecords([
          {
            id: baseId,
            type: 'rem',
            date: simpleDate || todayIso(),
            time: '',
            title: cleanTitle,
            odo: parseInt(remOdo, 10) || 0,
          },
        ]);
        resetForms();
        onShowToast('Lembrete salvo.', 'success');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const val = parseFloat(amount);
    if (!(val > 0)) {
      onShowToast('Informe o valor.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await onAddRecords([
        {
          id: baseId,
          type: activeForm,
          date: simpleDate || todayIso(),
          time: '',
          title: title.trim() || (activeForm === 'exp' ? 'Despesa' : 'Receita'),
          total: val,
        },
      ]);
      resetForms();
      onShowToast(
        activeForm === 'exp' ? 'Despesa registrada.' : 'Receita registrada.',
        'success'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!activeForm) {
    const options: Array<{
      type: RecordType;
      title: string;
      desc: string;
      icon: React.ComponentType<{ className?: string }>;
      iconColor: string;
    }> = [
      {
        type: 'fuel',
        title: 'Abastecimento',
        desc: 'Registrar novo abastecimento',
        icon: Fuel,
        iconColor: 'text-[#f97316]',
      },
      {
        type: 'exp',
        title: 'Despesa',
        desc: 'Manutenção, IPVA e outros gastos',
        icon: Wallet,
        iconColor: 'text-[#f472b6]',
      },
      {
        type: 'inc',
        title: 'Receita',
        desc: 'Corridas, fretes e ganhos',
        icon: TrendingUp,
        iconColor: 'text-[#34d399]',
      },
      {
        type: 'rem',
        title: 'Lembrete',
        desc: 'Seja notificado de manutenções',
        icon: Bell,
        iconColor: 'text-[#fbbf24]',
      },
    ];

    return (
      <div className="space-y-4">
        <h1 className="font-display text-[26px] sm:text-3xl font-bold tracking-tight text-white">
          O que você deseja registrar?
        </h1>

        <div className="grid grid-cols-2 gap-3 max-w-2xl">
          {options.map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.type}
                type="button"
                onClick={() => {
                  resetForms();
                  onSelectForm(opt.type);
                }}
                className="surface-glass hover:bg-white/15 rounded-[16px] p-4 sm:p-5 text-left transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]"
              >
                <div className="flex items-center gap-2 font-display text-[17px] font-bold text-white">
                  <Icon className={`w-5 h-5 shrink-0 ${opt.iconColor}`} />
                  <span>{opt.title}</span>
                </div>
                <small className="block text-[13px] text-[#b9b4d6] font-normal mt-1.5 leading-snug">
                  {opt.desc}
                </small>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const formTitleMap: Record<RecordType, string> = {
    fuel: 'Cadastrar abastecimento',
    exp: 'Nova despesa',
    inc: 'Nova receita',
    rem: 'Novo lembrete',
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onSelectForm(null)}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl surface-glass text-[#b9b4d6] hover:text-white transition-colors"
          aria-label="Voltar para opções de registro"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-display text-[26px] font-bold tracking-tight text-white">
          {formTitleMap[activeForm]}
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="surface-glass rounded-[18px] p-5 space-y-4"
      >
        {activeForm === 'fuel' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="f_date"
                  className="block text-[13px] text-[#b9b4d6] mb-1"
                >
                  Data e hora
                </label>
                <input
                  id="f_date"
                  type="datetime-local"
                  value={dateTime}
                  onChange={(e) => setDateTime(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] input-glass text-base focus:outline-none focus:border-[#f97316]"
                />
              </div>

              <div>
                <label
                  htmlFor="f_fuel"
                  className="block text-[13px] text-[#b9b4d6] mb-1"
                >
                  Tipo de combustível
                </label>
                <select
                  id="f_fuel"
                  value={fuel}
                  onChange={(e) => setFuel(e.target.value as FuelType)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] input-glass text-base focus:outline-none focus:border-[#f97316]"
                >
                  {FUEL_OPTIONS.map((opt) => (
                    <option
                      key={opt}
                      value={opt}
                      className="bg-[#14142e] text-white"
                    >
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="f_price"
                  className="block text-[13px] text-[#b9b4d6] mb-1"
                >
                  Preço por litro
                </label>
                <input
                  id="f_price"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  placeholder="R$ 0,00"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] input-glass font-num text-base focus:outline-none focus:border-[#f97316]"
                />
              </div>

              <div>
                <label
                  htmlFor="f_total"
                  className="block text-[13px] text-[#b9b4d6] mb-1"
                >
                  Valor total
                </label>
                <input
                  id="f_total"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  placeholder="R$ 0,00"
                  value={total}
                  onChange={(e) => setTotal(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] input-glass font-num text-base focus:outline-none focus:border-[#f97316]"
                />
              </div>
            </div>

            {liters1 > 0 && (
              <div className="text-[13px] text-[#b9b4d6] font-num">
                Litros: <strong className="text-white">{num(liters1, 2)} L</strong>
              </div>
            )}

            <label className="flex items-center gap-3.5 rounded-[12px] bg-white/10 border border-white/20 p-3.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isMixed}
                onChange={(e) => setIsMixed(e.target.checked)}
                className="sr-only"
              />
              <span
                className={`w-12 h-7 rounded-full relative transition-colors shrink-0 ${
                  isMixed ? 'bg-[#f97316]' : 'bg-white/30'
                }`}
              >
                <span
                  className={`absolute top-[3px] w-[22px] h-[22px] rounded-full bg-white transition-all ${
                    isMixed ? 'left-[23px]' : 'left-[3px]'
                  }`}
                />
              </span>
              <span className="text-base text-white">
                Abastecimento misto (gasolina + etanol)
              </span>
            </label>

            {isMixed && (
              <div className="space-y-3 pt-1">
                <div>
                  <label
                    htmlFor="f_fuel2"
                    className="block text-[13px] text-[#b9b4d6] mb-1"
                  >
                    Segundo combustível
                  </label>
                  <select
                    id="f_fuel2"
                    value={fuel2}
                    onChange={(e) => setFuel2(e.target.value as FuelType)}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] input-glass text-base focus:outline-none focus:border-[#f97316]"
                  >
                    {MIX_SECOND_FUEL_OPTIONS.map((opt) => (
                      <option
                        key={opt}
                        value={opt}
                        className="bg-[#14142e] text-white"
                      >
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="f_price2"
                      className="block text-[13px] text-[#b9b4d6] mb-1"
                    >
                      Preço por litro
                    </label>
                    <input
                      id="f_price2"
                      type="number"
                      step="0.01"
                      min="0"
                      inputMode="decimal"
                      placeholder="R$ 0,00"
                      value={price2}
                      onChange={(e) => setPrice2(e.target.value)}
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] input-glass font-num text-base focus:outline-none focus:border-[#f97316]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="f_total2"
                      className="block text-[13px] text-[#b9b4d6] mb-1"
                    >
                      Valor total
                    </label>
                    <input
                      id="f_total2"
                      type="number"
                      step="0.01"
                      min="0"
                      inputMode="decimal"
                      placeholder="R$ 0,00"
                      value={total2}
                      onChange={(e) => setTotal2(e.target.value)}
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] input-glass font-num text-base focus:outline-none focus:border-[#f97316]"
                    />
                  </div>
                </div>

                {liters2 > 0 && (
                  <div className="text-[13px] text-[#b9b4d6] font-num">
                    Litros:{' '}
                    <strong className="text-white">{num(liters2, 2)} L</strong>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="f_odo"
                  className="block text-[13px] text-[#b9b4d6] mb-1"
                >
                  Hodômetro (km)
                </label>
                <input
                  id="f_odo"
                  type="number"
                  min="1"
                  inputMode="numeric"
                  placeholder="Ex: 12345"
                  value={odo}
                  onChange={(e) => setOdo(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] input-glass font-num text-base focus:outline-none focus:border-[#f97316]"
                />
                {lastFuel && (
                  <p className="text-[13px] text-[#b9b4d6] font-num mt-1.5">
                    Último hodômetro: {num(lastFuel.odo, 0)} km
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="f_station"
                  className="block text-[13px] text-[#b9b4d6] mb-1"
                >
                  Posto de combustível (opcional)
                </label>
                <input
                  id="f_station"
                  type="text"
                  placeholder="Nome do posto"
                  value={station}
                  onChange={(e) => setStation(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] input-glass text-base focus:outline-none focus:border-[#f97316]"
                />
              </div>
            </div>
          </>
        )}

        {activeForm === 'rem' && (
          <>
            <div>
              <label
                htmlFor="r_title"
                className="block text-[13px] text-[#b9b4d6] mb-1"
              >
                Lembrete
              </label>
              <input
                id="r_title"
                type="text"
                placeholder="Ex.: Troca de óleo"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] input-glass text-base focus:outline-none focus:border-[#f97316]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="r_date"
                  className="block text-[13px] text-[#b9b4d6] mb-1"
                >
                  Data
                </label>
                <input
                  id="r_date"
                  type="date"
                  value={simpleDate}
                  onChange={(e) => setSimpleDate(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] input-glass text-base focus:outline-none focus:border-[#f97316]"
                />
              </div>

              <div>
                <label
                  htmlFor="r_odo"
                  className="block text-[13px] text-[#b9b4d6] mb-1"
                >
                  Ou ao atingir (km, opcional)
                </label>
                <input
                  id="r_odo"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={remOdo}
                  onChange={(e) => setRemOdo(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] input-glass font-num text-base focus:outline-none focus:border-[#f97316]"
                />
              </div>
            </div>
          </>
        )}

        {(activeForm === 'exp' || activeForm === 'inc') && (
          <>
            <div>
              <label
                htmlFor="s_title"
                className="block text-[13px] text-[#b9b4d6] mb-1"
              >
                Descrição
              </label>
              <input
                id="s_title"
                type="text"
                placeholder={
                  activeForm === 'exp'
                    ? 'Ex.: IPVA, revisão'
                    : 'Ex.: Corridas do dia'
                }
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] input-glass text-base focus:outline-none focus:border-[#f97316]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="s_total"
                  className="block text-[13px] text-[#b9b4d6] mb-1"
                >
                  Valor (R$)
                </label>
                <input
                  id="s_total"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] input-glass font-num text-base focus:outline-none focus:border-[#f97316]"
                />
              </div>

              <div>
                <label
                  htmlFor="s_date"
                  className="block text-[13px] text-[#b9b4d6] mb-1"
                >
                  Data
                </label>
                <input
                  id="s_date"
                  type="date"
                  value={simpleDate}
                  onChange={(e) => setSimpleDate(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] input-glass text-base focus:outline-none focus:border-[#f97316]"
                />
              </div>
            </div>
          </>
        )}

        <div className="pt-2 space-y-2.5">
          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[52px] rounded-[14px] btn-primary-grad disabled:opacity-60 font-bold text-lg transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            {submitting ? 'Salvando...' : 'Salvar'}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => onSelectForm(null)}
            className="w-full min-h-[44px] rounded-[14px] bg-white/15 hover:bg-white/20 disabled:opacity-60 text-white font-bold text-[15px] transition-colors duration-150"
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
