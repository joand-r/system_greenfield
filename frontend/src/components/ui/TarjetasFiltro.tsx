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

/** Color sólido de cada tono (barra inferior y punto de alerta) */
const SOLIDO: Record<TonoResumen, string> = {
  aviso: 'bg-amber-500',
  info: 'bg-sky-500',
  ok: 'bg-emerald-500',
  peligro: 'bg-red-500',
  neutro: 'bg-gray-400',
  primario: 'bg-primary dark:bg-emerald-400',
  violeta: 'bg-violet-500',
};

/** La tarjeta elegida toma el color de su tono (en vez de ser siempre verde) */
const ACTIVA: Record<TonoResumen, string> = {
  aviso: 'data-[activo=true]:border-amber-500 data-[activo=true]:bg-amber-500/10 dark:data-[activo=true]:border-amber-400',
  info: 'data-[activo=true]:border-sky-500 data-[activo=true]:bg-sky-500/10 dark:data-[activo=true]:border-sky-400',
  ok: 'data-[activo=true]:border-emerald-500 data-[activo=true]:bg-emerald-500/10 dark:data-[activo=true]:border-emerald-400',
  peligro: 'data-[activo=true]:border-red-500 data-[activo=true]:bg-red-500/10 dark:data-[activo=true]:border-red-400',
  neutro: 'data-[activo=true]:border-gray-400 data-[activo=true]:bg-gray-500/10 dark:data-[activo=true]:border-gray-300',
  primario: 'data-[activo=true]:border-primary data-[activo=true]:bg-primary/5 dark:data-[activo=true]:border-emerald-400',
  violeta: 'data-[activo=true]:border-violet-500 data-[activo=true]:bg-violet-500/10 dark:data-[activo=true]:border-violet-400',
};

/** Número resaltado cuando hay algo que atender (solo avisos y peligros) */
const NUMERO: Partial<Record<TonoResumen, string>> = { aviso: 'text-amber-600 dark:text-amber-400', peligro: 'text-red-600 dark:text-red-400' };

export interface OpcionResumen<V extends string> {
  valor: V;
  titulo: string;
  icono: IconType;
  tono: TonoResumen;
  /** Cuántos hay; mientras es null se muestra un guion */
  cuenta: number | null;
  /** Texto grande en lugar del número (por ejemplo "1.250 L"); la barra sigue usando la cuenta */
  valorTexto?: string;
  /** Línea pequeña bajo el título (por ejemplo "2 atrasadas"); se ve con el color del tono */
  detalle?: string;
}

const COLUMNAS_SM: Record<number, string> = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3' };
const COLUMNAS: Record<number, string> = { 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5', 6: 'lg:grid-cols-6' };

/** Tarjetas de resumen que a la vez filtran la lista: número grande, icono de color y estado elegido resaltado. */
export function TarjetasFiltro<V extends string>({ opciones, valor, onChange, etiqueta = 'Filtrar', sinBarra = false, columnasMovil = 2 }: { opciones: OpcionResumen<V>[]; valor: V; onChange: (v: V) => void; etiqueta?: string; sinBarra?: boolean; columnasMovil?: 1 | 2 }) {
  // La barra de abajo muestra qué parte del total es cada tarjeta (el total es la tarjeta mayor)
  const mayor = Math.max(0, ...opciones.map((o) => o.cuenta ?? 0));
  return (
    <div className={`grid gap-3 ${columnasMovil === 1 ? `grid-cols-1 ${COLUMNAS_SM[opciones.length] ?? ''}` : 'grid-cols-2'} ${COLUMNAS[opciones.length] ?? 'lg:grid-cols-4'}`} role="tablist" aria-label={etiqueta}>
      {opciones.map(({ valor: v, titulo, icono: Icono, tono, cuenta, detalle, valorTexto }, pos) => {
        const n = cuenta ?? 0;
        const atender = n > 0 && (tono === 'aviso' || tono === 'peligro');
        return (
          <BotonTarjeta key={v || 'todas'} rol="tab" activo={valor === v} onClick={() => onChange(v)} className={`relative flex items-center gap-3 overflow-hidden p-3.5 pb-4 text-left data-[activo=true]:shadow-md ${columnasMovil === 2 && opciones.length % 2 === 1 && pos === opciones.length - 1 ? 'col-span-2 lg:col-span-1' : ''} ${ACTIVA[tono]}`}>
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${COLOR[tono]} ${n === 0 && cuenta != null ? 'opacity-50' : ''}`}><Icono className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1">
              <span className={`block font-titulo text-2xl font-bold leading-none ${n === 0 && cuenta != null ? 'text-black/35 dark:text-white/35' : NUMERO[tono] ?? 'text-black dark:text-white'}`}>{valorTexto ?? cuenta ?? '–'}</span>
              <span className="mt-1 block truncate text-[11px] font-semibold text-body-color dark:text-body-color-dark">{titulo}</span>
              {detalle && <span className={`block truncate text-[10px] font-bold ${NUMERO[tono] ?? 'text-body-color dark:text-body-color-dark'}`}>{detalle}</span>}
            </span>
            {atender && <span className={`absolute right-3 top-3 h-2 w-2 rounded-full ${SOLIDO[tono]}`} aria-hidden />}
            {mayor > 0 && !sinBarra && (
              <span className="absolute inset-x-0 bottom-0 h-1 bg-black/5 dark:bg-white/10" aria-hidden>
                <span className={`block h-full rounded-r-full ${SOLIDO[tono]}`} style={{ width: `${Math.round((n / mayor) * 100)}%` }} />
              </span>
            )}
          </BotonTarjeta>
        );
      })}
    </div>
  );
}
