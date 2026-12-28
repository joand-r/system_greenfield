export type TipoColumna = 'texto' | 'entero' | 'decimal' | 'bs' | 'fecha';
export type CeldaReporte = string | number | null;

export interface ColumnaReporte {
  titulo: string;
  tipo?: TipoColumna;
  peso?: number;
  ancho?: number;
  ocultarMovil?: boolean;
  lineas?: number;
  tonos?: Record<string, 'ok' | 'aviso' | 'info' | 'neutro' | 'error'>;
}

export interface FilaReporte {
  id: string;
  celdas: CeldaReporte[];
  anulada?: boolean;
}

export interface ResumenReporte {
  etiqueta: string;
  valor: string;
}

export interface ModeloReporte {
  titulo: string;
  periodo: string;
  filtros: string[];
  resumen: ResumenReporte[];
  columnas: ColumnaReporte[];
  filas: FilaReporte[];
  totales: CeldaReporte[] | null;
  archivo: string;
}

export const esNumerica = (t?: TipoColumna): boolean => t === 'entero' || t === 'decimal' || t === 'bs';

export const fechaDMA = (iso: string): string => {
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
};

export const textoCelda = (c: CeldaReporte, tipo: TipoColumna = 'texto'): string => {
  if (c === null || c === undefined || c === '') return '';
  if (typeof c === 'string') return tipo === 'fecha' && /^\d{4}-\d{2}-\d{2}/.test(c) ? fechaDMA(c) : c;
  if (tipo === 'entero') return Math.round(c).toLocaleString('es-BO');
  if (tipo === 'bs') return c.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return c.toLocaleString('es-BO', { maximumFractionDigits: 2 });
};

export const sumaColumna = (filas: FilaReporte[], i: number): number =>
  Math.round(
    filas.reduce((t, f) => t + (f.anulada || typeof f.celdas[i] !== 'number' ? 0 : (f.celdas[i] as number)), 0) * 1000,
  ) / 1000;
