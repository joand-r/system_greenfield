export interface CrearSolicitudDto {
  equipoId?: unknown;
  tipo?: unknown;
  urgencia?: unknown;
  descripcion?: unknown;
  tareaIds?: unknown[];
  tallerId?: unknown;
  lectura?: unknown;
  montoEstimado?: unknown;
}

export interface ReenviarSolicitudDto {
  nota?: unknown;
}

export interface ResolverSolicitudDto {
  accion?: string;
  motivo?: unknown;
  montoAprobado?: unknown;
}
