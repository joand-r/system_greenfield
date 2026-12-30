export type Id = number | string;

export type TipoActividad =
  'PRESTAMO' | 'TRASPASO' | 'REVISION' | 'MANTENIMIENTO' | 'SINIESTRO' | 'ENTREGA' | 'BAJA' | 'INCIDENCIA';
export type EstadoActividad = 'EN_CURSO' | 'FINALIZADA' | 'ANULADA';
export type Validacion = 'PENDIENTE' | 'VALIDADO' | 'OBSERVADO';
export type SituacionVehiculo = 'DISPONIBLE' | 'ASIGNADO' | 'EN_PRESTAMO' | 'EN_TALLER';

export interface VehiculoControl {
  id: Id;
  codigo: string;
  nombre: string;
  imagen?: string | null;
  placa: string;
  modelo?: string | null;
  color?: string | null;
  anho?: number | null;
  tipo_vehiculo?: string | null;
  lugar?: string | null;
  kilometraje_actual: number;
  kilometraje_fecha?: string | null;
  kilometraje_fuente?: string | null;
  situacion: SituacionVehiculo;
  comercial_actual?: string | null;
  comercial_actual_id?: Id | null;
  asignado_personal_id?: Id | null;
  asignado_cargo?: string | null;
  entrega_actual_id?: Id | null;
  asignado_desde?: string | null;
  disponible_acta?: boolean;
  solicitudes_abiertas?: number;
  acceso?: 'ASIGNADA' | 'PRESTAMO';
  prestamo_desde?: string | null;
  alertas?: AlertaVehiculo[];
}

export interface AlertaVehiculo {
  tipo: 'KM' | 'REPETIDO';
  activo_id: Id;
  servicio: string;
  cada_km?: number | null;
  km_base?: number | null;
  km_actual?: number | null;
  km_recorridos?: number | null;
  solicitud_id?: Id | null;
  comercial?: string | null;
  fecha_base?: string | null;
}

export interface ActividadResumen {
  id: Id;
  codigo: string;
  tipo: TipoActividad;
  estado: EstadoActividad;
  activo_id: Id;
  placa: string;
  vehiculo: string;
  personal_id?: Id | null;
  comercial?: string | null;
  comercial_nuevo?: string | null;
  kilometraje: number;
  motivo?: string | null;
  fecha_inicio: string;
  hora_inicio?: string | null;
  fecha_fin?: string | null;
  hora_fin?: string | null;
  taller?: string | null;
  validacion?: Validacion | null;
  total_fotos: number;
  created_at: string;
  lugar?: string | null;
  conductor?: string | null;
}

export interface FotoActividad {
  id: Id;
  url: string;
}

export interface DetalleMantenimientoItem {
  id: Id;
  tipo_mantenimiento_id: Id;
  nombre: string;
  nota?: string | null;
  realizado?: boolean | null;
  extra?: boolean | null;
}

export interface AccesorioRevisado {
  accesorio_id: Id;
  nombre: string;
  tiene: boolean;
}

export type TipoDanio = 'PUBLICO' | 'PRIVADO' | 'AMBOS';

export interface VehiculoTercero {
  tipo: 'VEHICULO';
  conductor_nombre: string;
  licencia: string;
  placa: string;
}

export interface ActividadDetalle extends ActividadResumen {
  fotos: FotoActividad[];
  km_devolucion?: number | null;
  observaciones_devolucion?: string | null;
  accesorios?: AccesorioRevisado[];
  detalle_revision?: string | null;
  acta_firmada_url?: string | null;
  observacion?: string | null;
  taller_id?: Id;
  taller_direccion?: string | null;
  factura_url?: string | null;
  detalle_url?: string | null;
  factura_monto?: string | number | null;
  validacion_nota?: string | null;
  validado_at?: string | null;
  validado_por_nombre?: string | null;
  detalles?: DetalleMantenimientoItem[];
  conductor_es_comercial?: boolean;
  conductor_licencia?: string | null;
  licencia_foto_url?: string | null;
  danio_tercero?: boolean;
  danio_tipo?: TipoDanio | null;
  danio_descripcion?: string | null;
  terceros?: VehiculoTercero[];
  receptor_nombre?: string;
  receptor_ci?: string;
  receptor_cargo?: string;
  receptor_zona?: string;
  veh_placa?: string;
  veh_modelo?: string | null;
  veh_tipo?: string | null;
  veh_anho?: number | null;
  veh_chasis?: string | null;
  capacidad_carga_kg?: number;
  origen?: 'ACTA' | 'CARGA_INICIAL';
  cond_funcionamiento?: boolean;
  cond_sin_danos?: boolean;
  cond_fotos?: boolean;
  observaciones?: string | null;
  formato_codigo?: string;
  formato_revision?: number;
  firmante_nombre?: string;
  firmante_cargo?: string;
  baja_id?: Id | null;
  entrega_id?: Id | null;
  entrega_fecha?: string | null;
}

export interface Persona {
  id: Id;
  nombre: string;
  departamento?: string;
  cargo?: string;
  ci?: string | null;
  zona?: string | null;
  vehiculo_asignado?: string | null;
  vehiculo_asignado_id?: Id | null;
}

export interface AccesorioOpcion {
  id: Id;
  nombre: string;
  tipo_vehiculo?: string | null;
  detalle?: string | null;
  en_acta?: boolean;
  orden_acta?: number | null;
}

export interface OpcionesFormulario {
  accesorios: AccesorioOpcion[];
  tipos_mantenimiento: { id: Id; nombre: string; detalle?: string | null }[];
  talleres: { id: Id; nombre: string; direccion: string }[];
  personal: Persona[];
}

export interface DatosBase {
  activo_id: Id;
  personal_id?: Id;
  kilometraje: number;
  motivo?: string;
  fotos?: string[];
}
interface Periodo {
  fecha_inicio: string;
  hora_inicio: string;
  fecha_fin?: string;
  hora_fin?: string;
}
export type CrearPrestamo = DatosBase & Periodo;
export type CrearIncidencia = { activo_id: Id; descripcion: string; fotos?: string[]; fecha?: string; hora?: string };
export type CrearRevision = DatosBase & {
  fecha: string;
  accesorios: { accesorio_id: Id; tiene: boolean }[];
  detalle: string;
};
export type CrearMantenimiento = DatosBase &
  Periodo & { observacion?: string; taller_id: Id; detalles: { tipo_mantenimiento_id: Id; nota?: string }[] };

export type CrearSiniestro = DatosBase & {
  fecha: string;
  hora: string;
  lugar: string;
  conductor_es_comercial: boolean;
  conductor_nombre?: string;
  conductor_licencia: string;
  licencia_foto_url?: string;
  danio_tercero: boolean;
  danio_tipo?: TipoDanio;
  danio_descripcion?: string;
  terceros?: VehiculoTercero[];
};

export interface ItemChecklist {
  accesorio_id: Id;
  tiene: boolean;
}

export interface CrearEntrega {
  activo_id: Id;
  personal_id: Id;
  fecha: string;
  hora: string;
  kilometraje: number;
  ci: string;
  cargo: string;
  zona: string;
  capacidad_carga_kg: number;
  accesorios: ItemChecklist[];
  cond_funcionamiento: boolean;
  cond_sin_danos: boolean;
  observaciones?: string;
  fotos?: string[];
}

export interface CrearBaja {
  activo_id: Id;
  fecha: string;
  hora: string;
  kilometraje: number;
  motivo?: string;
  observaciones?: string;
  accesorios: ItemChecklist[];
  fotos?: string[];
}

export interface CerrarActividad {
  fecha_fin: string;
  hora_fin: string;
  km_devolucion?: number;
  observaciones?: string;
}

export interface ValidarMantenimiento {
  resultado: 'VALIDADO' | 'OBSERVADO';
  nota?: string;
  factura_url?: string;
  detalle_url?: string;
  factura_monto?: number;
  detalles: { id: Id; realizado: boolean }[];
  extras?: { tipo_mantenimiento_id: Id; nota?: string }[];
}

export type EstadoCatalogo = 'ACTIVO' | 'INACTIVO';
export interface ItemCatalogo {
  id: Id;
  nombre: string;
  estado: EstadoCatalogo;
  detalle?: string | null;
  tipo_vehiculo?: string | null;
  direccion?: string | null;
  en_acta?: boolean;
  orden_acta?: number | null;
}
