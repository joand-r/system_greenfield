import React from 'react';
import type { Gasto } from './types';

/** Gastado (salió del fondo) · Por reponer (pasó el fondo) · Repuesto (cerrado) · Anulado */
export const InsigniaEstadoGasto: React.FC<{ gasto: Pick<Gasto, 'estado' | 'reposicion_id' | 'sobre_fondo'> }> = ({ gasto }) => {
  const [texto, clase] =
    gasto.estado === 'ANULADO'
      ? ['Anulado', 'bg-red-500/10 text-red-600 dark:text-red-400']
      : gasto.reposicion_id != null
        ? ['Repuesto', 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white']
        : gasto.sobre_fondo
          ? ['Por reponer', 'bg-amber-500/10 text-amber-700 dark:text-amber-400']
          : ['Gastado', 'bg-gray-light text-body-color dark:bg-white/10 dark:text-white'];
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${clase}`}>{texto}</span>;
};
