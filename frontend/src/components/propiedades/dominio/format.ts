export { bs, montoTexto, fechaCorta } from '../../cajaChica/format';

export const cant = (n: number | null | undefined): string =>
  Number(n ?? 0).toLocaleString('es-BO', { maximumFractionDigits: 2 });

export const siglas = (t: string): string =>
  t
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
