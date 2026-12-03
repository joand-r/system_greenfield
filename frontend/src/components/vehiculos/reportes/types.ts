import type { Id } from '../types';

export type EstadoFilaDetalle = 'PENDIENTE' | 'FIRMADA' | 'RESERVADA' | 'EN_TALLER';

/** Una camioneta en trámite (solicitud) o en el taller (mantenimiento abierto) del Reporte de detalles */
export interface FilaDetalleCamioneta {
  origen: 'SOLICITUD' | 'MANTENIMIENTO';
  solicitud_id: Id | null;
  actividad_id: Id | null;
  activo_id: Id;
  placa: string;
  comercial: string | null;
  estado: string;
  estado_clave: EstadoFilaDetalle;
  /** Lo que pidió el comercial: cada trabajo con su nota */
  trabajos: string[];
  nota_comercial: string | null;
  taller: string | null;
  /** YYYY-MM-DD */
  fecha_ingreso: string | null;
  hora_ingreso: string | null;
  fecha_entrega: string | null;
  /** Lo completa el operador */
  observaciones: string | null;
  /** Lo acordado con el jefe */
  se_quedo_en: string | null;
  se_quedo_en_at: string | null;
}

export interface GuardarSeguimiento {
  solicitud_id?: Id;
  actividad_id?: Id;
  fecha_entrega_estimada: string | null;
  observaciones: string | null;
  se_quedo_en: string | null;
}

/** Clave estable de una fila (el mantenimiento manda sobre la solicitud de la que vino) */
export const claveFila = (f: Pick<FilaDetalleCamioneta, 'origen' | 'actividad_id' | 'solicitud_id'>) =>
  f.origen === 'MANTENIMIENTO' ? `M${f.actividad_id}` : `S${f.solicitud_id}`;
