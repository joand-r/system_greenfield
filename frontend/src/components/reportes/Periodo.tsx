import React, { useMemo, useState } from 'react';
import { SegmentedSwitch } from '../ui/SegmentedSwitch';
import { SelectorMultiple } from '../ui/SelectorMultiple';
import { hoyISO } from '../../utils/fecha';

export type Periodo = 'hoy' | '7' | '30' | 'mes' | 'campana' | 'fechas';

const haceDias = (n: number): string => {
  const d = new Date(`${hoyISO()}T12:00:00`);
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

export interface CampanaPeriodo {
  id: number;
  nombre: string;
  inicio: string;
  fin: string | null;
  abierta?: boolean;
}

export const usePeriodo = (inicial: Periodo = '30', campanas: CampanaPeriodo[] = []) => {
  const hoy = hoyISO();
  const [periodo, setPeriodoBase] = useState<Periodo>(inicial);
  const [desdeP, setDesdeP] = useState(haceDias(29));
  const [hastaP, setHastaP] = useState(hoy);
  const [campanaId, setCampanaId] = useState('');
  const campana = campanas.find((x) => String(x.id) === campanaId) ?? null;

  const rango = useMemo((): { desde: string; hasta: string } => {
    if (periodo === 'hoy') return { desde: hoy, hasta: hoy };
    if (periodo === '7') return { desde: haceDias(6), hasta: hoy };
    if (periodo === '30') return { desde: haceDias(29), hasta: hoy };
    if (periodo === 'mes') return { desde: `${hoy.slice(0, 8)}01`, hasta: hoy };
    if (periodo === 'campana' && campana)
      return { desde: campana.inicio.slice(0, 10), hasta: (campana.fin ?? hoy).slice(0, 10) };
    return desdeP <= hastaP ? { desde: desdeP, hasta: hastaP } : { desde: hastaP, hasta: desdeP };
  }, [periodo, campana, desdeP, hastaP, hoy]);

  const setPeriodo = (v: Periodo) => {
    setPeriodoBase(v);
    if (v === 'campana' && !campanaId && campanas.length)
      setCampanaId(String((campanas.find((x) => x.abierta) ?? campanas[campanas.length - 1]).id));
  };
  return { periodo, setPeriodo, desdeP, setDesdeP, hastaP, setHastaP, campanaId, setCampanaId, campanas, rango };
};

export type ControlPeriodo = ReturnType<typeof usePeriodo>;

export const BarraPeriodo: React.FC<{ control: ControlPeriodo }> = ({ control: c }) => (
  <div className="flex flex-wrap items-end gap-3">
    <div className="max-w-full overflow-x-auto [&_button]:whitespace-nowrap">
      <SegmentedSwitch<Periodo>
        aria-label="Período"
        value={c.periodo}
        onChange={c.setPeriodo}
        options={[
          { value: 'hoy', label: 'Hoy' },
          { value: '7', label: '7 días' },
          { value: '30', label: '30 días' },
          { value: 'mes', label: 'Mes' },
          ...(c.campanas.length ? [{ value: 'campana' as Periodo, label: 'Campaña' }] : []),
          { value: 'fechas', label: 'Fechas' },
        ]}
      />
    </div>
    {c.periodo === 'campana' && (
      <SelectorMultiple
        unica
        etiqueta="Campaña"
        todos="Elige la campaña"
        opciones={c.campanas.map((x) => ({ valor: String(x.id), texto: x.nombre }))}
        valor={c.campanaId ? [c.campanaId] : []}
        onChange={(v) => v[0] && c.setCampanaId(v[0])}
      />
    )}
    {c.periodo === 'fechas' && (
      <span className="flex items-center gap-2">
        <input
          type="date"
          aria-label="Desde"
          value={c.desdeP}
          max={c.hastaP}
          onChange={(e) => e.target.value && c.setDesdeP(e.target.value)}
          className="campo campo-sm w-auto"
        />
        <span className="text-body-color">a</span>
        <input
          type="date"
          aria-label="Hasta"
          value={c.hastaP}
          min={c.desdeP}
          max={hoyISO()}
          onChange={(e) => e.target.value && c.setHastaP(e.target.value)}
          className="campo campo-sm w-auto"
        />
      </span>
    )}
  </div>
);
