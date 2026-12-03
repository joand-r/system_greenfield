import type { EstadoDocumento } from './types';

/** Etiqueta y colores de cada estado de un documento */
export const ESTADO_DOCUMENTO: Record<EstadoDocumento, { label: string; clase: string }> = {
  VIGENTE: { label: 'Vigente', clase: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' },
  POR_VENCER: { label: 'Por vencer', clase: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300' },
  VENCIDO: { label: 'Vencido', clase: 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300' },
  SIN_VENCIMIENTO: { label: 'Sin vencimiento', clase: 'bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-300' },
};

/** "vence en 10 días" / "venció hace 18 días" */
export const textoVencimiento = (dias?: number | null): string => {
  if (dias == null) return '';
  if (dias < 0) return `venció hace ${-dias} ${-dias === 1 ? 'día' : 'días'}`;
  if (dias === 0) return 'vence hoy';
  return `vence en ${dias} ${dias === 1 ? 'día' : 'días'}`;
};

export const tamanoLegible = (bytes: number): string => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
