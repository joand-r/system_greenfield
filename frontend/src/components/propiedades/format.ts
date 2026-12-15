export { bs, montoTexto, fechaCorta } from '../cajaChica/format';

/** 1234.5 → "1.234,5" (cantidades: hasta 2 decimales, sin ceros de más) */
export const cant = (n: number | null | undefined): string => Number(n ?? 0).toLocaleString('es-BO', { maximumFractionDigits: 2 });

/** "Gerencia Norte" → "GN" (para avatares y siglas) */
export const siglas = (t: string): string =>
  t
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
