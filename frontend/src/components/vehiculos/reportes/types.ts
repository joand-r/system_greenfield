import type { Id } from '../types';

export type EstadoFilaDetalle = 'PENDIENTE' | 'FIRMADA' | 'RESERVADA' | 'EN_TALLER';

export interface FilaDetalleCamioneta {
  origen: 'SOLICITUD' | 'MANTENIMIENTO';
  solicitud_id: Id | null;
  actividad_id: Id | null;
  activo_id: Id;
  placa: string;
  comercial: string | null;
  estado: string;
  estado_clave: EstadoFilaDetalle;
  trabajos: string[];
  nota_comercial: string | null;
  taller: string | null;
  fecha_ingreso: string | null;
  hora_ingreso: string | null;
  fecha_entrega: string | null;
  observaciones: string | null;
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

export const claveFila = (f: Pick<FilaDetalleCamioneta, 'origen' | 'actividad_id' | 'solicitud_id'>) =>
  f.origen === 'MANTENIMIENTO' ? `M${f.actividad_id}` : `S${f.solicitud_id}`;
