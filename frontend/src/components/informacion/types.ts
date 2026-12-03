import type { Id } from '../vehiculos/types';

/** Estado de vencimiento de un documento (lo usan estados.ts e InsigniaEstadoDocumento) */
export type EstadoDocumento = 'VIGENTE' | 'POR_VENCER' | 'VENCIDO' | 'SIN_VENCIMIENTO';

/** Un PDF del vehículo: solo nombre y archivo */
export interface DocumentoVehiculo {
  id: Id;
  activo_id: Id;
  nombre: string;
  archivo_nombre: string;
  tamano_bytes: number;
  subido_por?: string | null;
  created_at: string;
}

/** Resumen de un documento, tal como se muestra dentro de la carpeta del vehículo */
export type DocumentoResumen = Pick<DocumentoVehiculo, 'id' | 'nombre' | 'archivo_nombre' | 'tamano_bytes'>;

/** Vehículo con la cantidad de documentos que tiene (panel de Información Vehicular) */
export interface VehiculoInfo {
  id: Id;
  codigo: string;
  nombre: string;
  placa: string;
  modelo?: string | null;
  color?: string | null;
  anho?: number | null;
  tipo_vehiculo?: string | null;
  imagen?: string | null;
  comercial_actual?: string | null;
  docs_total?: number;
  /** Del más antiguo al más nuevo */
  documentos?: DocumentoResumen[];
}

/** Acta de entrega guardada (PDF), con la persona y la camioneta */
export interface ActaInfo extends DocumentoVehiculo {
  actividad_id: Id;
  colaborador: string;
  cargo?: string | null;
  placa: string;
  fecha_entrega: string;
  /** La persona sigue con esa camioneta (todavía no se dio de baja) */
  vigente: boolean;
}

export interface DetalleInformacion {
  vehiculo: VehiculoInfo;
  documentos: DocumentoVehiculo[];
}

export interface SubirDocumento {
  nombre: string;
  archivo: File;
  /** Si es el acta de una entrega: id de esa actividad */
  actividad_id?: Id;
}

export const MAX_MB_PDF = 10;

export const tamanoLegible = (bytes: number): string => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
