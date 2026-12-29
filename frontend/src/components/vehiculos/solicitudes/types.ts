import type { AlertaVehiculo, Id, VehiculoControl } from '../types';

export type EstadoSolicitud = 'PENDIENTE' | 'FIRMADA' | 'RESERVADA' | 'COMPLETADA' | 'RECHAZADA' | 'CANCELADA';

export interface TrabajoSolicitud {
  id?: Id;
  tipo_mantenimiento_id: Id;
  nombre?: string;
  nota?: string | null;
}

export interface UltimoMantenimiento {
  servicio: string;
  kilometraje: number;
  proveedor?: string | null;
  fecha: string;
  tipos_ids?: (string | number)[];
}

export type OrigenSolicitud = 'COMERCIAL' | 'ENCARGADO';

export interface SolicitudMantenimiento {
  id: Id;
  codigo: string;
  estado: EstadoSolicitud;
  origen?: OrigenSolicitud;
  creada_por_nombre?: string | null;
  activo_id: Id;
  placa: string;
  vehiculo: string;
  modelo?: string | null;
  comercial_id: Id;
  comercial: string;
  kilometraje: number;
  es_rutinario: boolean;
  es_reparacion: boolean;
  es_menor?: boolean;
  taller_id?: Id | null;
  taller?: string | null;
  taller_direccion?: string | null;
  observaciones?: string | null;
  fecha_agenda?: string | null;
  hora_agenda_inicio?: string | null;
  hora_agenda_fin?: string | null;
  firmada_at?: string | null;
  firmado_url?: string | null;
  reservada_at?: string | null;
  motivo_rechazo?: string | null;
  actividad_id?: Id | null;
  created_at: string;
  creada_offline_en?: string | null;
  detalles?: TrabajoSolicitud[];
  ultima?: UltimoMantenimiento | null;
  alertas?: AlertaVehiculo[];
}

export interface MiVehiculoDatos {
  vehiculos: VehiculoControl[];
  solicitudes_activas?: SolicitudMantenimiento[];
  solicitud_activa: SolicitudMantenimiento | null;
  solicitudes: SolicitudMantenimiento[];
}

export interface OpcionesSolicitud {
  talleres: { id: Id; nombre: string; direccion?: string | null }[];
  tipos_mantenimiento: { id: Id; nombre: string; detalle?: string | null }[];
}

export interface PrepararSolicitud {
  vehiculo: VehiculoControl;
  ultima: UltimoMantenimiento | null;
}

export interface CrearSolicitud {
  kilometraje: number;
  es_rutinario: boolean;
  es_reparacion: boolean;
  es_menor?: boolean;
  taller_id: Id;
  observaciones?: string;
  detalles: { tipo_mantenimiento_id: Id; nota?: string }[];
}

export interface ReservarSolicitud {
  fecha_agenda: string;
  hora_agenda_inicio: string;
  hora_agenda_fin?: string;
}
