import { hoyISO } from '../../utils/fecha';
import {
  NOMBRE_COMBUSTIBLES,
  NOMBRE_TANQUE,
  type CargaCombustible,
  type ClaveLista,
  type Deposito,
  type Equipo,
  type EstadoPropiedades,
  type Item,
  type MantenimientoEquipo,
  type PlanTarea,
  type SolicitudMant,
} from '../../components/propiedades/types';

export const calcularStock = (e: EstadoPropiedades): Map<string, number> => {
  const m = new Map<string, number>();
  const sumar = (dep: number, item: number, c: number) => m.set(`${dep}:${item}`, (m.get(`${dep}:${item}`) ?? 0) + c);
  e.entradas.forEach((x) => x.items.forEach((l) => sumar(x.depositoId, l.itemId, l.cantidad)));
  e.salidas
    .filter((s) => s.estado === 'emitida')
    .forEach((s) => s.items.forEach((l) => sumar(s.depositoId, l.itemId, -(l.cantidad - l.devuelto))));
  e.cargas.forEach((c) => sumar(c.depositoId, c.itemId, -c.litros));
  e.traspasos.forEach((t) =>
    t.items.forEach((l) => {
      sumar(t.origenId, l.itemId, -l.cantidad);
      sumar(t.destinoId, l.itemId, l.cantidad);
    }),
  );
  e.ajustes.forEach((a) => sumar(a.depositoId, a.itemId, a.cantidad));
  return m;
};
export const stockDe = (m: Map<string, number>, depositoId: number, itemId: number): number =>
  Math.round((m.get(`${depositoId}:${itemId}`) ?? 0) * 1000) / 1000;

export const costoPromedio = (e: EstadoPropiedades, itemId: number): number => {
  let cant = 0;
  let total = 0;
  e.entradas.forEach((x) =>
    x.items
      .filter((l) => l.itemId === itemId && l.costoUnit > 0)
      .forEach((l) => ((cant += l.cantidad), (total += l.cantidad * l.costoUnit))),
  );
  return cant > 0 ? total / cant : 0;
};

export const nombreLista = (e: EstadoPropiedades, id: number | null | undefined): string =>
  id == null ? '—' : (e.listas.find((l) => l.id === id)?.nombre ?? '—');
export const valoresLista = (e: EstadoPropiedades, lista: ClaveLista, soloActivos = true) =>
  e.listas.filter((l) => l.lista === lista && (!soloActivos || l.activo));
export const nombreOperador = (e: EstadoPropiedades, id: number | null | undefined): string =>
  id == null ? '—' : (e.personas.find((x) => x.id === id)?.nombre ?? '—');
export const nombrePersonal = (e: EstadoPropiedades, id: number | null | undefined): string =>
  id == null ? '—' : (e.personal.find((p) => p.id === id)?.nombre ?? '—');
export const propiedadDeDeposito = (e: EstadoPropiedades, depositoId: number): number | undefined =>
  e.depositos.find((d) => d.id === depositoId)?.propiedadId;
export const esTanque = (e: EstadoPropiedades, d: Deposito): boolean => nombreLista(e, d.tipoId) === NOMBRE_TANQUE;
export const esCombustible = (e: EstadoPropiedades, i: Item): boolean =>
  nombreLista(e, i.categoriaId) === NOMBRE_COMBUSTIBLES;

export const lecturaActual = (e: EstadoPropiedades, q: Equipo): number =>
  Math.max(
    q.lecturaInicial,
    ...e.bitacora.filter((b) => b.equipoId === q.id).map((b) => b.lecturaFinal),
    ...e.cargas.filter((c) => c.equipoId === q.id).map((c) => c.lectura),
    ...e.mantenimientos.filter((m) => m.equipoId === q.id).map((m) => m.lectura),
  );

export const SOLICITUD_ABIERTA: SolicitudMant['estado'][] = ['enviada', 'observada', 'aprobada'];
export const solicitudAbiertaDeTarea = (e: EstadoPropiedades, tareaId: number): SolicitudMant | null =>
  e.solicitudes.find((s) => SOLICITUD_ABIERTA.includes(s.estado) && s.tareaIds.includes(tareaId)) ?? null;

export interface EstadoTarea {
  tarea: PlanTarea;
  estado: 'vencida' | 'proxima' | 'al_dia' | 'sin_historial';
  ultima: MantenimientoEquipo | null;
  faltaMedidor: number | null;
  faltaDias: number | null;
}

const dias = (desde: string, hasta: string) =>
  Math.round((new Date(hasta).getTime() - new Date(desde).getTime()) / 86400000);

export const estadoTareas = (e: EstadoPropiedades, q: Equipo): EstadoTarea[] => {
  const act = lecturaActual(e, q);
  const hoy = hoyISO();
  return e.planTareas
    .filter((t) => t.equipoId === q.id && t.activo)
    .map((tarea) => {
      const ultima =
        e.mantenimientos
          .filter((m) => m.equipoId === q.id && m.tareaIds.includes(tarea.id))
          .sort((a, b) => b.fecha.localeCompare(a.fecha))[0] ?? null;
      const base = ultima
        ? { fecha: ultima.fecha, lectura: ultima.lectura }
        : tarea.ultimaFecha || tarea.ultimaLectura != null
          ? { fecha: tarea.ultimaFecha, lectura: tarea.ultimaLectura }
          : null;
      if (!base) return { tarea, estado: 'sin_historial', ultima, faltaMedidor: null, faltaDias: null };
      const faltaMedidor =
        tarea.cadaValor != null && base.lectura != null ? base.lectura + tarea.cadaValor - act : null;
      const faltaDias = tarea.cadaDias != null && base.fecha ? tarea.cadaDias - dias(base.fecha, hoy) : null;
      if (faltaMedidor == null && faltaDias == null)
        return { tarea, estado: 'sin_historial', ultima, faltaMedidor: null, faltaDias: null };
      const vencida = (faltaMedidor != null && faltaMedidor <= 0) || (faltaDias != null && faltaDias <= 0);
      const proxima =
        (faltaMedidor != null && tarea.cadaValor != null && faltaMedidor <= tarea.cadaValor * 0.1) ||
        (faltaDias != null && faltaDias <= 7);
      return { tarea, estado: vencida ? 'vencida' : proxima ? 'proxima' : 'al_dia', ultima, faltaMedidor, faltaDias };
    });
};

export interface TramoCarga {
  previa: CargaCombustible;
  recorrido: number;
  litros: number;
  valor: number;
  unidad: string;
}

export const tramoCarga = (e: EstadoPropiedades, c: CargaCombustible): TramoCarga | null => {
  const q = e.equipos.find((x) => x.id === c.equipoId);
  if (!q || !c.tanqueLleno) return null;
  const antes = (x: CargaCombustible, y: CargaCombustible) => x.fecha < y.fecha || (x.fecha === y.fecha && x.id < y.id);
  const propias = e.cargas.filter((x) => x.equipoId === c.equipoId);
  const previa = propias.filter((x) => x.tanqueLleno && antes(x, c)).sort((a, b) => b.lectura - a.lectura)[0];
  if (!previa || c.lectura <= previa.lectura) return null;
  const recorrido = c.lectura - previa.lectura;
  const litros = propias
    .filter((x) => antes(previa, x) && (x.id === c.id || antes(x, c)))
    .reduce((t, x) => t + x.litros, 0);
  return q.tipoMedidor === 'horas'
    ? { previa, recorrido, litros, valor: litros / recorrido, unidad: 'L/h' }
    : { previa, recorrido, litros, valor: (litros / recorrido) * 100, unidad: 'L/100 km' };
};

export const rendimientoCarga = (
  e: EstadoPropiedades,
  c: CargaCombustible,
): { valor: number; unidad: string } | null => {
  const t = tramoCarga(e, c);
  return t ? { valor: t.valor, unidad: t.unidad } : null;
};
