import { MODO_DEMO } from '../../config/env';
import { datosDemoPropiedades } from '../../mocks/propiedades.demo';
import { type EstadoPropiedades, type Resultado } from '../../components/propiedades/types';

export const vacio = (): EstadoPropiedades => ({
  miPersonalId: null,
  propiedadActiva: 'todas',
  propiedades: [],
  personal: [],
  personas: [],
  proveedores: [],
  talleres: [],
  activosDisponibles: [],
  listas: [],
  depositos: [],
  items: [],
  entradas: [],
  salidas: [],
  traspasos: [],
  ajustes: [],
  incidentes: [],
  conteos: [],
  equipos: [],
  bitacora: [],
  planTareas: [],
  mantenimientos: [],
  solicitudes: [],
  cargas: [],
  lotes: [],
  campanas: [],
  lotesCampana: [],
});

export let estado: EstadoPropiedades = MODO_DEMO ? datosDemoPropiedades() : vacio();
export const oyentes = new Set<() => void>();

export const leerEstado = (): EstadoPropiedades => estado;
export const suscribir = (f: () => void): (() => void) => {
  oyentes.add(f);
  return () => {
    oyentes.delete(f);
  };
};
export const poner = (parche: Partial<EstadoPropiedades>) => {
  estado = { ...estado, ...parche };
  oyentes.forEach((f) => f());
};

export const sigId = (a: { id: number }[]) => a.reduce((m, x) => Math.max(m, x.id), 0) + 1;
export const numero = (prefijo: string, a: { id: number }[]) => `${prefijo}-${String(sigId(a)).padStart(4, '0')}`;
export const upsert = <T extends { id: number }>(
  a: T[],
  d: Omit<T, 'id'> & { id?: number },
): { lista: T[]; id: number } => {
  if (d.id != null && a.some((x) => x.id === d.id))
    return { lista: a.map((x) => (x.id === d.id ? ({ ...x, ...d } as T) : x)), id: d.id };
  const id = sigId(a);
  return { lista: [...a, { ...d, id } as T], id };
};
export const siguienteNumero = (codigos: string[]): number =>
  codigos.reduce((m, c) => Math.max(m, Number(c.match(/(\d+)$/)?.[1] ?? 0)), 0) + 1;
export const mal = (error: string): Resultado => ({ ok: false, error });

export const reemplazarEstado = (e: EstadoPropiedades): void => {
  estado = e;
};

export const avisar = (): void => oyentes.forEach((f) => f());
