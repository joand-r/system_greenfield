import { BadRequestException } from '@nestjs/common';

/** Hoy en Bolivia (YYYY-MM-DD), sin depender de la zona horaria del servidor */
export const hoyBolivia = (): string => new Date().toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' });

export const mal = (mensaje: string): never => {
  throw new BadRequestException(mensaje);
};

/** "El depósito" → "el depósito" (para frases como "Falta el depósito") */
const enFrase = (campo: string): string => (campo.startsWith('¿') || !campo ? campo : campo.charAt(0).toLowerCase() + campo.slice(1));

export const entero = (v: any, campo: string, opcional = false): number | null => {
  if (v === null || v === undefined || v === '') {
    if (opcional) return null;
    return mal(`Falta ${enFrase(campo)}`);
  }
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) return mal(`${campo}: el valor no es válido`);
  return n;
};

export const decimal = (v: any, campo: string, o: { min?: number; mayorQueCero?: boolean; opcional?: boolean } = {}): number | null => {
  if (v === null || v === undefined || v === '') {
    if (o.opcional) return null;
    return mal(`Falta ${enFrase(campo)}`);
  }
  const n = Number(v);
  if (!Number.isFinite(n)) return mal(`${campo}: debe ser un número`);
  if (o.mayorQueCero && n <= 0) return mal(`${campo}: debe ser mayor que cero`);
  if (o.min !== undefined && n < o.min) return mal(`${campo}: no puede ser menor que ${o.min}`);
  return Math.round(n * 1000) / 1000;
};

export const texto = (v: any, campo: string, o: { max?: number; requerido?: boolean } = {}): string | null => {
  const t = typeof v === 'string' ? v.trim() : '';
  if (!t) {
    if (o.requerido) return mal(`Falta ${enFrase(campo)}`);
    return null;
  }
  if (t.length > (o.max ?? 200)) return mal(`${campo}: es demasiado largo (máximo ${o.max ?? 200} caracteres)`);
  return t;
};

export const fecha = (v: any, campo: string, opcional = false): string | null => {
  if (v === null || v === undefined || v === '') {
    if (opcional) return null;
    return mal(`Falta ${enFrase(campo)}`);
  }
  const f = String(v).slice(0, 10);
  const d = new Date(`${f}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== f) return mal(`${campo}: la fecha no es válida`);
  return f;
};

export const arreglo = (v: any, campo: string, opcional = false): any[] => {
  if (!Array.isArray(v) || (!opcional && v.length === 0)) return mal(`Agrega al menos un ítem a ${campo}`);
  return v;
};

/** Líneas { itemId, cantidad }: sin ítems repetidos y con cantidad mayor que cero */
export const lineas = (v: any, campo = 'la lista'): { itemId: number; cantidad: number; [k: string]: any }[] => {
  const a = arreglo(v, campo);
  const vistos = new Set<number>();
  return a.map((l) => {
    const itemId = entero(l?.itemId, 'el ítem') as number;
    if (vistos.has(itemId)) return mal('Hay un ítem repetido: junta las cantidades en una sola línea');
    vistos.add(itemId);
    return { ...l, itemId, cantidad: decimal(l?.cantidad, 'La cantidad', { mayorQueCero: true }) as number };
  });
};
