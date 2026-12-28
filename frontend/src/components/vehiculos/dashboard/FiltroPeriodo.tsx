import React from 'react';
import { PERIODOS, rangoDe, type PeriodoClave } from './periodos';
import type { FiltroDashboard } from './types';
import { Chip } from '../../ui/Controles';

interface Props {
  periodo: PeriodoClave;
  filtro: FiltroDashboard;
  vehiculos: { id: number; placa: string | null; nombre: string }[];
  onPeriodo: (p: PeriodoClave, rango?: { desde: string; hasta: string }) => void;
  onFiltro: (f: FiltroDashboard) => void;
}

const campo =
  'rounded-lg border border-stroke bg-white px-3 py-2 text-xs font-semibold text-black outline-none focus:border-primary dark:border-stroke-dark dark:bg-dark dark:text-white';

export const FiltroPeriodo: React.FC<Props> = ({ periodo, filtro, vehiculos, onPeriodo, onFiltro }) => (
  <div className="tarjeta flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Período">
      {PERIODOS.map((p) => (
        <Chip
          activo={periodo === p.clave}
          key={p.clave}
          type="button"
          onClick={() => onPeriodo(p.clave, p.clave === 'PERSONALIZADO' ? undefined : rangoDe(p.clave))}
        >
          {p.etiqueta}
        </Chip>
      ))}
    </div>

    <div className="flex flex-wrap items-center gap-2">
      {periodo === 'PERSONALIZADO' && (
        <>
          <input
            type="date"
            aria-label="Desde"
            value={filtro.desde}
            max={filtro.hasta}
            onChange={(e) => e.target.value && onFiltro({ ...filtro, desde: e.target.value })}
            className={campo}
          />
          <span className="text-xs text-body-color">a</span>
          <input
            type="date"
            aria-label="Hasta"
            value={filtro.hasta}
            min={filtro.desde}
            onChange={(e) => e.target.value && onFiltro({ ...filtro, hasta: e.target.value })}
            className={campo}
          />
        </>
      )}
      <select
        aria-label="Camioneta"
        value={filtro.activo_id ?? ''}
        onChange={(e) => onFiltro({ ...filtro, activo_id: e.target.value ? Number(e.target.value) : undefined })}
        className={campo}
      >
        <option value="">Todas las camionetas</option>
        {vehiculos.map((v) => (
          <option key={v.id} value={v.id}>
            {v.placa ? `${v.placa} · ` : ''}
            {v.nombre}
          </option>
        ))}
      </select>
    </div>
  </div>
);
