import React from 'react';
import type { IconType } from 'react-icons';
import { VscArrowDown, VscArrowUp } from 'react-icons/vsc';

interface Props {
  titulo: string;
  valor: string;
  detalle?: string;
  icono?: IconType;
  /** % contra el período anterior. En gastos, subir es "malo" (rojo) y bajar "bueno" (verde). */
  variacion?: number | null;
  /** Resalta la tarjeta (p. ej. algo pendiente que requiere atención) */
  atencion?: boolean;
}

/** Cuadro con un número grande: lo primero que se lee del dashboard */
export const TarjetaKpi: React.FC<Props> = ({ titulo, valor, detalle, icono: Icono, variacion, atencion }) => (
  <div className={`tarjeta flex flex-col gap-1 p-4 ${atencion ? 'ring-1 ring-amber-400/60' : ''}`}>
    <div className="flex items-center justify-between gap-2">
      <p className="text-xs font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">{titulo}</p>
      {Icono && (
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${atencion ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400' : 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white'}`}>
          <Icono className="h-4 w-4" />
        </span>
      )}
    </div>
    <p className="font-titulo text-xl font-bold text-black dark:text-white sm:text-2xl">{valor}</p>
    <div className="flex flex-wrap items-center gap-2">
      {variacion != null && (
        <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${variacion > 0 ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400' : variacion < 0 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-gray-100 text-body-color dark:bg-white/10'}`}>
          {variacion > 0 ? <VscArrowUp className="h-3 w-3" /> : variacion < 0 ? <VscArrowDown className="h-3 w-3" /> : null}
          {Math.abs(variacion).toLocaleString('es-BO', { maximumFractionDigits: 1 })}%
        </span>
      )}
      {detalle && <p className="text-[11px] text-body-color dark:text-body-color-dark">{detalle}</p>}
    </div>
  </div>
);
