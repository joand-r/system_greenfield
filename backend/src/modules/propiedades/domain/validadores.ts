import { BadRequestException } from '@nestjs/common';

export const hoyBolivia = (): string => new Date().toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' });

export function mal(mensaje: string): never {
  throw new BadRequestException(mensaje);
}

const enFrase = (campo: string): string =>
  campo.startsWith('¿') || !campo ? campo : campo.charAt(0).toLowerCase() + campo.slice(1);

export function entero(v: unknown, campo: string): number;
export function entero(v: unknown, campo: string, opcional: false): number;
export function entero(v: unknown, campo: string, opcional: boolean): number | null;
export function entero(v: unknown, campo: string, opcional = false): number | null {
  if (v === null || v === undefined || v === '') {
    if (opcional) return null;
    return mal(`Falta ${enFrase(campo)}`);
  }
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) return mal(`${campo}: el valor no es válido`);
  return n;
}

type OpcionesDecimal = { min?: number; mayorQueCero?: boolean };

export function decimal(v: unknown, campo: string, o?: OpcionesDecimal & { opcional?: false }): number;
export function decimal(v: unknown, campo: string, o: OpcionesDecimal & { opcional?: boolean }): number | null;
export function decimal(v: unknown, campo: string, o: OpcionesDecimal & { opcional?: boolean } = {}): number | null {
  if (v === null || v === undefined || v === '') {
    if (o.opcional) return null;
    return mal(`Falta ${enFrase(campo)}`);
  }
  const n = Number(v);
  if (!Number.isFinite(n)) return mal(`${campo}: debe ser un número`);
  if (o.mayorQueCero && n <= 0) return mal(`${campo}: debe ser mayor que cero`);
  if (o.min !== undefined && n < o.min) return mal(`${campo}: no puede ser menor que ${o.min}`);
  return Math.round(n * 1000) / 1000;
}

export function texto(v: unknown, campo: string, o: { max?: number; requerido: true }): string;
export function texto(v: unknown, campo: string, o?: { max?: number; requerido?: boolean }): string | null;
export function texto(v: unknown, campo: string, o: { max?: number; requerido?: boolean } = {}): string | null {
  const t = typeof v === 'string' ? v.trim() : '';
  if (!t) {
    if (o.requerido) return mal(`Falta ${enFrase(campo)}`);
    return null;
  }
  if (t.length > (o.max ?? 200)) return mal(`${campo}: es demasiado largo (máximo ${o.max ?? 200} caracteres)`);
  return t;
}

export function fecha(v: unknown, campo: string): string;
export function fecha(v: unknown, campo: string, opcional: false): string;
export function fecha(v: unknown, campo: string, opcional: boolean): string | null;
export function fecha(v: unknown, campo: string, opcional = false): string | null {
  if (v === null || v === undefined || v === '') {
    if (opcional) return null;
    return mal(`Falta ${enFrase(campo)}`);
  }
  const f = String(v).slice(0, 10);
  const d = new Date(`${f}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== f)
    return mal(`${campo}: la fecha no es válida`);
  return f;
}

export const arreglo = (v: unknown, campo: string, opcional = false): Record<string, unknown>[] => {
  if (!Array.isArray(v) || (!opcional && v.length === 0)) return mal(`Agrega al menos un ítem a ${campo}`);
  return v as Record<string, unknown>[];
};

export const lineas = (
  v: unknown,
  campo = 'la lista',
): { itemId: number; cantidad: number; [k: string]: unknown }[] => {
  const a = arreglo(v, campo);
  const vistos = new Set<number>();
  return a.map((l) => {
    const itemId = entero(l?.itemId, 'el ítem') as number;
    if (vistos.has(itemId)) return mal('Hay un ítem repetido: junta las cantidades en una sola línea');
    vistos.add(itemId);
    return { ...l, itemId, cantidad: decimal(l?.cantidad, 'La cantidad', { mayorQueCero: true }) as number };
  });
};
