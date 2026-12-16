import React from 'react';
import type { IconType } from 'react-icons';
import { BotonTarjeta } from './Controles';

export type TonoResumen = 'aviso' | 'info' | 'ok' | 'peligro' | 'neutro' | 'primario' | 'violeta';

const COLOR: Record<TonoResumen, string> = {
  aviso: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  info: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
  ok: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  peligro: 'bg-red-500/10 text-red-600 dark:text-red-400',
  neutro: 'bg-gray-500/10 text-gray-600 dark:text-gray-300',
  primario: 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white',
  violeta: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
};

export interface OpcionResumen<V extends string> {
  valor: V;
  titulo: string;
  icono: IconType;
  tono: TonoResumen;
  /** Cuántos hay; mientras es null se muestra un guion */
  cuenta: number | null;
}

const COLUMNAS: Record<number, string> = { 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5', 6: 'lg:grid-cols-6' };

/** Tarjetas de resumen que a la vez filtran la lista: número grande, icono de color y estado elegido resaltado. */
export function TarjetasFiltro<V extends string>({ opciones, valor, onChange, etiqueta = 'Filtrar' }: { opciones: OpcionResumen<V>[]; valor: V; onChange: (v: V) => void; etiqueta?: string }) {
  return (
    <div className={`grid grid-cols-2 gap-3 ${COLUMNAS[opciones.length] ?? 'lg:grid-cols-4'}`} role="tablist" aria-label={etiqueta}>
      {opciones.map(({ valor: v, titulo, icono: Icono, tono, cuenta }) => (
        <BotonTarjeta key={v || 'todas'} rol="tab" activo={valor === v} onClick={() => onChange(v)} className="flex items-center gap-3 p-3.5 text-left">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${COLOR[tono]}`}><Icono className="h-5 w-5" /></span>
          <span className="min-w-0">
            <span className="block font-titulo text-2xl font-bold leading-none text-black dark:text-white">{cuenta ?? '–'}</span>
            <span className="mt-1 block truncate text-[11px] font-semibold text-body-color dark:text-body-color-dark">{titulo}</span>
          </span>
        </BotonTarjeta>
      ))}
    </div>
  );
}
