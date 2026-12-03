import type { EstadoFilaDetalle } from './types';

/** "2026-11-24" → "24/11/2026" (sin cambios por zona horaria) */
export const fechaCorta = (iso?: string | null): string => {
  if (!iso) return '';
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
};

export const ESTADOS_FILA: Record<EstadoFilaDetalle, { texto: string; clase: string; punto: string }> = {
  PENDIENTE: { texto: 'Solicitada', clase: 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400', punto: 'bg-amber-500' },
  FIRMADA: { texto: 'Pendiente de aprobación', clase: 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400', punto: 'bg-sky-500' },
  RESERVADA: { texto: 'Aprobada, aún no ingresa', clase: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400', punto: 'bg-emerald-500' },
  EN_TALLER: { texto: 'En taller', clase: 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white', punto: 'bg-primary dark:bg-white' },
};
