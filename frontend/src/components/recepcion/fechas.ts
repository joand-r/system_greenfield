const aFecha = (iso: string): Date => {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(a, m - 1, d);
};
const hoy = (): Date => {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
};
const DIA = 86400000;

export const fechaCorta = (iso?: string | null): string =>
  iso ? aFecha(iso).toLocaleDateString('es-BO', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const diasHasta = (iso: string): number => Math.round((aFecha(iso).getTime() - hoy().getTime()) / DIA);

export const diasHastaCumple = (iso: string): number => {
  const n = aFecha(iso);
  const h = hoy();
  let prox = new Date(h.getFullYear(), n.getMonth(), n.getDate());
  if (prox < h) prox = new Date(h.getFullYear() + 1, n.getMonth(), n.getDate());
  return Math.round((prox.getTime() - h.getTime()) / DIA);
};

export const edad = (iso: string): number => {
  const n = aFecha(iso);
  const h = hoy();
  let e = h.getFullYear() - n.getFullYear();
  if (h < new Date(h.getFullYear(), n.getMonth(), n.getDate())) e -= 1;
  return e;
};

export const DIAS_AVISO = 30;

export type EstadoLicencia = { tono: 'ok' | 'aviso' | 'peligro' | 'neutro'; texto: string };

export const estadoVencimiento = (iso?: string | null, femenino = true): EstadoLicencia => {
  if (!iso) return { tono: 'neutro', texto: 'Sin fecha' };
  const d = diasHasta(iso);
  if (d < 0) return { tono: 'peligro', texto: femenino ? 'Vencida' : 'Vencido' };
  if (d <= DIAS_AVISO) return { tono: 'aviso', texto: d === 0 ? 'Vence hoy' : `Vence en ${d} d` };
  return { tono: 'ok', texto: 'Vigente' };
};

export const estadoLicencia = (iso?: string | null): EstadoLicencia => estadoVencimiento(iso, true);
