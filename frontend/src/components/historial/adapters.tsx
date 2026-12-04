import { HistorialLinea, HistorialAsignacionCelular, HistorialMovimientoCelular } from '../../services/telefonia/linea.service';
import { Movimiento } from '../../services/activos/movimiento.service';
import { HistorialItem } from './HistorialTimeline';
import { DetalleEventoLinea } from './DetalleEventoLinea';

/**
 * Adaptadores: convierten los datos de cada módulo al formato común `HistorialItem`.
 * Para historiales nuevos (vehículos, personal...) basta agregar aquí otra función.
 */

export const TITULOS_EVENTO_LINEA: Record<string, string> = {
  ASIGNACION: 'Asignación',
  ACTIVACION: 'Activación',
  REACTIVACION: 'Reactivación',
  TRANSFERENCIA: 'Transferencia de personal',
  REASIGNACION: 'Reasignación',
  CAMBIO_PLAN: 'Cambio de plan',
  CAMBIO_EQUIPO: 'Cambio de equipo',
  EDICION: 'Edición de datos',
  BAJA: 'Baja de línea',
  DESHABILITACION: 'Deshabilitación',
};

export const claseBadgeEvento = (evento: string): string => {
  switch (evento) {
    case 'ASIGNACION':
    case 'ACTIVACION':
    case 'REACTIVACION':
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400';
    case 'TRANSFERENCIA':
    case 'REASIGNACION':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400';
    case 'CAMBIO_PLAN':
      return 'bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400';
    case 'CAMBIO_EQUIPO':
      return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400';
    case 'EDICION':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400';
    case 'BAJA':
    case 'DESHABILITACION':
      return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400';
    default:
      return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
  }
};

/** Resumen de una línea para la vista de tabla */
const resumenEventoLinea = (h: HistorialLinea): string => {
  const partes: string[] = [];
  if (h.personal_nuevo_nombre || h.personal_anterior_nombre)
    partes.push(h.personal_anterior_nombre && h.personal_nuevo_nombre && h.personal_anterior_nombre !== h.personal_nuevo_nombre ? `${h.personal_anterior_nombre} ➜ ${h.personal_nuevo_nombre}` : h.personal_nuevo_nombre || h.personal_anterior_nombre || '');
  if (h.plan_nuevo_nombre || h.plan_anterior_nombre)
    partes.push(h.plan_anterior_nombre && h.plan_nuevo_nombre && h.plan_anterior_nombre !== h.plan_nuevo_nombre ? `${h.plan_anterior_nombre} ➜ ${h.plan_nuevo_nombre}` : h.plan_nuevo_nombre || h.plan_anterior_nombre || '');
  if (h.activo_nuevo_codigo || h.activo_anterior_codigo)
    partes.push(h.activo_anterior_codigo && h.activo_nuevo_codigo && h.activo_anterior_codigo !== h.activo_nuevo_codigo ? `${h.activo_anterior_codigo} ➜ ${h.activo_nuevo_codigo}` : h.activo_nuevo_codigo || h.activo_anterior_codigo || '');
  return partes.filter(Boolean).join(' · ') || h.motivo || '';
};

export const eventoLineaToItem = (h: HistorialLinea): HistorialItem => ({
  id: h.id,
  resumen: resumenEventoLinea(h),
  titulo: TITULOS_EVENTO_LINEA[h.tipo_evento] || h.tipo_evento,
  badge: h.tipo_evento,
  badgeClase: claseBadgeEvento(h.tipo_evento),
  fecha: h.fecha,
  usuario: h.usuario_nombre,
  estado: h.tipo_evento === 'BAJA' ? 'error' : undefined,
  detalle: <DetalleEventoLinea evento={h} />,
});

export const asignacionCelularToItem = (a: HistorialAsignacionCelular): HistorialItem => ({
  id: `asig-${a.id}`,
  titulo: `Línea ${a.linea_numero}`,
  badge: a.tipo_evento,
  badgeClase: claseBadgeEvento(a.tipo_evento),
  fecha: a.fecha,
  usuario: a.usuario_nombre,
  resumen: a.personal_nombre ? `Responsable: ${a.personal_nombre}` : a.motivo,
  descripcion: a.personal_nombre ? `Responsable: ${a.personal_nombre}` : undefined,
  detalle: a.motivo ? <p className="text-xs text-body-color dark:text-body-color-dark">{a.motivo}</p> : undefined,
});

export const movimientoCelularToItem = (m: HistorialMovimientoCelular): HistorialItem => ({
  id: `mov-${m.id}`,
  titulo: 'Movimiento',
  fecha: m.fecha_movimiento,
  usuario: m.responsable,
  descripcion: `${m.lugar_origen_nombre || 'Origen'} ➜ ${m.lugar_destino_nombre || 'Destino'}`,
  detalle: m.observaciones ? <p className="text-xs text-body-color dark:text-body-color-dark">{m.observaciones}</p> : undefined,
});

export const movimientoToItem = (m: Movimiento): HistorialItem => {
  const destino = m.lugar_destino_nombre || (m.estado ? `Estado: ${m.estado}` : 'Sin destino');
  const baja = ['DANADO', 'DONADO', 'VENDIDO'].includes(m.estado || '');
  return {
    id: m.id,
    titulo: m.tipo_movimiento ? m.tipo_movimiento.replace(/_/g, ' ') : 'Movimiento',
    badge: m.codigo_movimiento,
    fecha: m.fecha_movimiento || m.created_at,
    usuario: m.responsable,
    estado: baja ? 'error' : undefined,
    descripcion: `${m.lugar_origen_nombre || 'Origen'} ➜ ${destino}`,
    detalle: m.motivo || m.observaciones ? <p className="text-xs text-body-color dark:text-body-color-dark">{m.motivo || m.observaciones}</p> : undefined,
  };
};

/** Ordena del más reciente al más antiguo */
export const ordenarPorFechaDesc = <T extends { fecha?: string | Date | null }>(items: T[]): T[] =>
  [...items].sort((a, b) => new Date(b.fecha || 0).getTime() - new Date(a.fecha || 0).getTime());
