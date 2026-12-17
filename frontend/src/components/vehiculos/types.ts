/** Tipos del módulo Control Vehicular (reflejan lo que devuelve el backend) */
export type Id = number | string;

export type TipoActividad = 'PRESTAMO' | 'TRASPASO' | 'REVISION' | 'MANTENIMIENTO' | 'SINIESTRO' | 'ENTREGA' | 'BAJA' | 'INCIDENCIA';
export type EstadoActividad = 'EN_CURSO' | 'FINALIZADA' | 'ANULADA';
export type Validacion = 'PENDIENTE' | 'VALIDADO' | 'OBSERVADO';
/** ASIGNADO = tiene un acta de entrega vigente y está con su responsable */
export type SituacionVehiculo = 'DISPONIBLE' | 'ASIGNADO' | 'EN_PRESTAMO' | 'EN_TALLER';

export interface VehiculoControl {
  id: Id;
  codigo: string;
  nombre: string;
  /** Foto del activo (opcional) */
  imagen?: string | null;
  placa: string;
  modelo?: string | null;
  color?: string | null;
  anho?: number | null;
  tipo_vehiculo?: string | null;
  lugar?: string | null;
  kilometraje_actual: number;
  situacion: SituacionVehiculo;
  /** Persona a la que está asignado (acta de entrega vigente) */
  comercial_actual?: string | null;
  comercial_actual_id?: Id | null;
  asignado_personal_id?: Id | null;
  asignado_cargo?: string | null;
  /** Acta vigente (id de la actividad ENTREGA) y desde cuándo (YYYY-MM-DD) */
  entrega_actual_id?: Id | null;
  asignado_desde?: string | null;
  /** Se puede entregar con un acta: sin asignación vigente, fuera del taller y sin préstamo abierto */
  disponible_acta?: boolean;
  /** Solicitudes de mantenimiento que esperan al operador (firma o reserva) */
  solicitudes_abiertas?: number;
  /** Alertas vigentes: servicio que toca por kilometraje o servicio repetido */
  alertas?: AlertaVehiculo[];
}

/**
 * KM: toca un servicio por kilometraje (p. ej. cambio de aceite cada 8000 km).
 * REPETIDO: una solicitud pide un servicio que ya incluyó el mantenimiento inmediato anterior.
 */
export interface AlertaVehiculo {
  tipo: 'KM' | 'REPETIDO';
  activo_id: Id;
  servicio: string;
  cada_km?: number | null;
  /** KM: km del último servicio (o del primer registro). REPETIDO: km del mantenimiento anterior */
  km_base?: number | null;
  km_actual?: number | null;
  km_recorridos?: number | null;
  solicitud_id?: Id | null;
  comercial?: string | null;
  /** YYYY-MM-DD del último servicio / del mantenimiento anterior */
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
  /** Persona de la actividad (de Personal) */
  personal_id?: Id | null;
  /** Nombre de esa persona */
  comercial?: string | null;
  comercial_nuevo?: string | null;
  kilometraje: number;
  motivo?: string | null;
  /** YYYY-MM-DD */
  fecha_inicio: string;
  /** HH:mm */
  hora_inicio?: string | null;
  fecha_fin?: string | null;
  hora_fin?: string | null;
  taller?: string | null;
  validacion?: Validacion | null;
  total_fotos: number;
  created_at: string;
  /** Siniestro */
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
  /** Se hizo en el taller sin estar planificado */
  extra?: boolean | null;
}

export interface AccesorioRevisado {
  accesorio_id: Id;
  nombre: string;
  tiene: boolean;
}

export type TipoDanio = 'PUBLICO' | 'PRIVADO' | 'AMBOS';

/** Vehículo de un tercero involucrado en un siniestro */
export interface VehiculoTercero {
  tipo: 'VEHICULO';
  conductor_nombre: string;
  licencia: string;
  placa: string;
}

export interface ActividadDetalle extends ActividadResumen {
  fotos: FotoActividad[];
  km_devolucion?: number | null;
  accesorios?: AccesorioRevisado[];
  /** Revisión: la conclusión a la que se llegó */
  detalle_revision?: string | null;
  /** Entrega: foto o PDF del acta ya firmada */
  acta_firmada_url?: string | null;
  // mantenimiento
  observacion?: string | null;
  taller_id?: Id;
  taller_direccion?: string | null;
  factura_url?: string | null;
  /** Detalle del mantenimiento que entrega el taller (foto o PDF) */
  detalle_url?: string | null;
  factura_monto?: string | number | null;
  validacion_nota?: string | null;
  validado_at?: string | null;
  validado_por_nombre?: string | null;
  detalles?: DetalleMantenimientoItem[];
  // siniestro
  conductor_es_comercial?: boolean;
  conductor_licencia?: string | null;
  licencia_foto_url?: string | null;
  danio_tercero?: boolean;
  danio_tipo?: TipoDanio | null;
  danio_descripcion?: string | null;
  terceros?: VehiculoTercero[];
  // entrega (acta AC-ADM-01)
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
  /** ACTA = entrega con acta firmada · CARGA_INICIAL = asignación cargada sin acta */
  origen?: 'ACTA' | 'CARGA_INICIAL';
  cond_funcionamiento?: boolean;
  cond_sin_danos?: boolean;
  cond_fotos?: boolean;
  observaciones?: string | null;
  formato_codigo?: string;
  formato_revision?: number;
  firmante_nombre?: string;
  firmante_cargo?: string;
  /** Entrega: id de la baja que la cerró (si ya se dio de baja) */
  baja_id?: Id | null;
  /** Baja: acta que se cierra */
  entrega_id?: Id | null;
  entrega_fecha?: string | null;
}

/** Persona de Personal: puede recibir un vehículo (acta) o un préstamo */
export interface Persona {
  id: Id;
  nombre: string;
  departamento?: string;
  cargo?: string;
  ci?: string | null;
  zona?: string | null;
  /** Vehículo que tiene asignado hoy (una persona solo puede tener uno) */
  vehiculo_asignado?: string | null;
  vehiculo_asignado_id?: Id | null;
}

export interface AccesorioOpcion {
  id: Id;
  nombre: string;
  tipo_vehiculo?: string | null;
  detalle?: string | null;
  /** Forma parte del checklist del acta de entrega (AC-ADM-01) */
  en_acta?: boolean;
  orden_acta?: number | null;
}

export interface OpcionesFormulario {
  accesorios: AccesorioOpcion[];
  tipos_mantenimiento: { id: Id; nombre: string; detalle?: string | null }[];
  talleres: { id: Id; nombre: string; direccion: string }[];
  personal: Persona[];
}

// ── Lo que se envía al servidor ──
export interface DatosBase {
  activo_id: Id;
  /** Persona (de Personal). Obligatoria en el préstamo; en lo demás se usa a quien está asignado el vehículo */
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
/** Incidencia: la persona y el kilometraje los pone el sistema; sin fecha ni hora usa las del día */
export type CrearIncidencia = { activo_id: Id; descripcion: string; fotos?: string[]; fecha?: string; hora?: string };
export type CrearRevision = DatosBase & { fecha: string; accesorios: { accesorio_id: Id; tiene: boolean }[]; /** Conclusión de la revisión */ detalle: string };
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

/** Acta de entrega: asigna el vehículo a una persona */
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

/** Baja: se devuelve el vehículo y termina la asignación */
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
}

export interface ValidarMantenimiento {
  resultado: 'VALIDADO' | 'OBSERVADO';
  nota?: string;
  factura_url?: string;
  detalle_url?: string;
  factura_monto?: number;
  detalles: { id: Id; realizado: boolean }[];
  /** Trabajos hechos en el taller que no estaban planificados */
  extras?: { tipo_mantenimiento_id: Id; nota?: string }[];
}

// ── Catálogos de gestión ──
export type EstadoCatalogo = 'ACTIVO' | 'INACTIVO';
export interface ItemCatalogo {
  id: Id;
  nombre: string;
  estado: EstadoCatalogo;
  detalle?: string | null;
  tipo_vehiculo?: string | null;
  direccion?: string | null;
  /** Accesorio del checklist del acta de entrega */
  en_acta?: boolean;
  orden_acta?: number | null;
}
