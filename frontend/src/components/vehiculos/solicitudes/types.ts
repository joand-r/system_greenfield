import type { AlertaVehiculo, Id, VehiculoControl } from '../types';

export type EstadoSolicitud = 'PENDIENTE' | 'FIRMADA' | 'RESERVADA' | 'COMPLETADA' | 'RECHAZADA' | 'CANCELADA';

export interface TrabajoSolicitud {
  id?: Id;
  tipo_mantenimiento_id: Id;
  nombre?: string;
  nota?: string | null;
}

/** El bloque "Última solicitud" de la hoja: el último mantenimiento hecho al vehículo */
export interface UltimoMantenimiento {
  servicio: string;
  kilometraje: number;
  proveedor?: string | null;
  /** YYYY-MM-DD */
  fecha: string;
  /** Ids de los servicios que incluyó (para avisar si se vuelven a pedir) */
  tipos_ids?: (string | number)[];
}

/** Quién la inició: la persona del vehículo (comercial) o el encargado de Control Vehicular */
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
  /** Servicio menor: sin hoja, firma ni agenda; queda listo para ingresar al taller */
  es_menor?: boolean;
  taller_id?: Id | null;
  taller?: string | null;
  taller_direccion?: string | null;
  observaciones?: string | null;
  /** YYYY-MM-DD */
  fecha_agenda?: string | null;
  hora_agenda_inicio?: string | null;
  hora_agenda_fin?: string | null;
  firmada_at?: string | null;
  firmado_url?: string | null;
  reservada_at?: string | null;
  motivo_rechazo?: string | null;
  actividad_id?: Id | null;
  created_at: string;
  detalles?: TrabajoSolicitud[];
  ultima?: UltimoMantenimiento | null;
  /** Alertas del vehículo que importan al operador al revisar la solicitud */
  alertas?: AlertaVehiculo[];
}

export interface MiVehiculoDatos {
  vehiculos: VehiculoControl[];
  /** Las que siguen en trámite, de todos sus vehículos (puede tener más de uno) */
  solicitudes_activas?: SolicitudMantenimiento[];
  /** @deprecated una persona puede tener varias; usa `solicitudes_activas` o filtra `solicitudes` por vehículo */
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
