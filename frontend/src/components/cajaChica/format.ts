import { hoyISO } from '../../utils/fecha';
import type { ReciboPago } from './types';

export const montoTexto = (n: number | null | undefined): string =>
  Number(n ?? 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const bs = (n: number | null | undefined): string => `Bs ${montoTexto(n)}`;

export const fechaCorta = (iso?: string | null): string => {
  if (!iso) return '—';
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
};

export const periodoActual = (): string => hoyISO().slice(0, 7);

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export const periodoTexto = (periodo: string): string => {
  const [a, m] = periodo.split('-').map(Number);
  return MESES[m - 1] ? `${MESES[m - 1]} de ${a}` : periodo;
};

export const rangoDelMes = (periodo: string): { desde: string; hasta: string } => {
  const [a, m] = periodo.split('-').map(Number);
  const ultimo = new Date(a, m, 0).getDate();
  return { desde: `${periodo}-01`, hasta: `${periodo}-${String(ultimo).padStart(2, '0')}` };
};

export const periodoAnterior = (periodo: string): string => {
  const [a, m] = periodo.split('-').map(Number);
  const d = new Date(a, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export const constanciaTexto = (g: {
  factura_numero: string | null;
  recibo_numero: string | null;
  recibo_generado: boolean;
}): string => {
  const partes: string[] = [];
  if (g.factura_numero) partes.push(`Factura ${g.factura_numero}`);
  if (g.recibo_numero) partes.push(`Recibo ${g.recibo_numero}`);
  else if (g.recibo_generado) partes.push('Recibo por generar');
  return partes.join(' · ') || '—';
};

export const datosReciboDeGasto = (g: {
  fecha: string;
  monto: number;
  recibo_numero: string | null;
  recibo_concepto: string | null;
  recibo_pago?: ReciboPago | null;
  detalle: string;
}) => ({
  numero: g.recibo_numero,
  fecha: g.fecha,
  monto: g.monto,
  concepto: g.recibo_concepto || g.detalle,
  pago: g.recibo_pago ?? undefined,
});

export const numCorto = (n: number | null | undefined): string => {
  const v = Number(n ?? 0);
  return Number.isInteger(v) ? v.toLocaleString('es-BO', { maximumFractionDigits: 0 }) : montoTexto(v);
};

export const fechaPlanilla = (iso?: string | null): string => {
  if (!iso) return '';
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d}/${m}/${a}`;
};
