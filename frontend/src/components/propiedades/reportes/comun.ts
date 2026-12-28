import type { DatosPropiedades } from '../../../services/propiedades/usePropiedades';
import { cant } from '../dominio/format';
import { fechaDMA, type CeldaReporte, type FilaReporte } from '../../reportes/modelo';
import type { FiltrosReporte } from './tipos';
import { cumple, cumpleTexto, idsDe, textoFiltro, unico, valores } from '../../reportes/filtros';

export { cumple, cumpleTexto, idsDe, textoFiltro, unico, valores };

export type P = DatosPropiedades;
export type F = FiltrosReporte;

export const num = (s: string): number | null => (s === '' ? null : Number(s));
export const r3 = (n: number) => Math.round(n * 1000) / 1000;
export const r2 = (n: number) => Math.round(n * 100) / 100;
export const unir = (...partes: (string | null | undefined | false)[]) => partes.filter(Boolean).join(' · ');
export const sinCero = (n: number): number | null => (n === 0 ? null : n);

export const dentro = (f: F, fecha: string): boolean => {
  const d = fecha.slice(0, 10);
  return d >= f.desde && d <= f.hasta;
};

export const periodoTexto = (f: F): string =>
  f.desde === f.hasta ? fechaDMA(f.desde) : `${fechaDMA(f.desde)} – ${fechaDMA(f.hasta)}`;
export const nombreArchivo = (base: string, f: F): string => `${base}_${f.desde}_${f.hasta}`;

export const medidor = (tipo: 'horas' | 'km'): string => (tipo === 'horas' ? 'h' : 'km');

export const contexto = (p: P, f: F) => {
  const propId = num(f.propiedadId);
  const enAlcance = (id: number | null | undefined): boolean =>
    id != null && p.enVisibles(id) && (propId == null || id === propId);
  const items = new Map(p.e.items.map((i) => [i.id, i]));
  const equipos = new Map(p.e.equipos.map((q) => [q.id, q]));
  const depositos = new Map(p.e.depositos.map((d) => [d.id, d]));
  const lotes = new Map(p.e.lotes.map((l) => [l.id, l]));
  const q = f.q.trim().toLowerCase();
  const memo = new Map<number, number>();
  const costoDe = (itemId: number): number => {
    if (!memo.has(itemId)) memo.set(itemId, p.costo(itemId));
    return memo.get(itemId)!;
  };
  const labores = valores(f.labor).map((x) => x.trim().toLowerCase());
  return {
    costos: p.puede.costos,
    propId,
    enAlcance,
    depEnAlcance: (id: number) => enAlcance(depositos.get(id)?.propiedadId),
    items,
    equipos,
    depositos,
    lotes,
    nombreDeposito: (id: number) => depositos.get(id)?.nombre ?? '—',
    nombreItem: (id: number) => items.get(id)?.nombre ?? '—',
    unidadItem: (id: number) => {
      const i = items.get(id);
      return i ? p.lista(i.unidadId) : '';
    },
    codigoEquipo: (id: number | null) => (id == null ? '' : (equipos.get(id)?.codigo ?? '')),
    codigoLote: (id: number | null) => (id == null ? '' : (lotes.get(id)?.codigo ?? '')),
    propiedadDe: (propiedadId: number) => p.propiedad(propiedadId),
    costoDe,
    coincide: (...partes: (string | number | null | undefined)[]) => !q || partes.join(' ').toLowerCase().includes(q),
    laborOk: (l: string) => !labores.length || labores.includes(l.trim().toLowerCase()),
    textoPropiedad: propId == null ? null : `Propiedad: ${p.propiedad(propId)}`,
  };
};
export type Contexto = ReturnType<typeof contexto>;

export const totalesDe = (n: number, filas: FilaReporte[], columnas: number[]): CeldaReporte[] | null => {
  if (!columnas.length) return null;
  const t: CeldaReporte[] = Array(n).fill(null);
  t[0] = 'Total';
  columnas.forEach((i) => {
    t[i] = r3(
      filas.reduce((s, f) => s + (f.anulada || typeof f.celdas[i] !== 'number' ? 0 : (f.celdas[i] as number)), 0),
    );
  });
  return t;
};

export const bsTexto = (n: number): string =>
  `Bs ${n.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const litrosTexto = (n: number): string => `${cant(n)} L`;
