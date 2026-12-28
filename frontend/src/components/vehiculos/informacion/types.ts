import type { Id } from '../types';

export interface DocumentoVehiculo {
  id: Id;
  activo_id: Id;
  nombre: string;
  archivo_nombre: string;
  tamano_bytes: number;
  subido_por?: string | null;
  created_at: string;
}

export type DocumentoResumen = Pick<DocumentoVehiculo, 'id' | 'nombre' | 'archivo_nombre' | 'tamano_bytes'>;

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
  documentos?: DocumentoResumen[];
}

export interface ActaInfo extends DocumentoVehiculo {
  actividad_id: Id;
  colaborador: string;
  cargo?: string | null;
  placa: string;
  fecha_entrega: string;
  vigente: boolean;
}

export interface DetalleInformacion {
  vehiculo: VehiculoInfo;
  documentos: DocumentoVehiculo[];
}

export interface ResultadoSubida {
  id: Id;
  tamano_original?: number;
  tamano_final?: number;
  optimizado?: boolean;
  paginas?: number;
  calidad_reducida?: boolean;
}

export interface SubirDocumento {
  nombre: string;
  archivo: File;
  actividad_id?: Id;
}

export interface SubirFotos {
  nombre: string;
  fotos: File[];
  actividad_id?: Id;
}

export const MAX_FOTOS = 10;
export const MAX_MB_FOTO = 12;

export const MAX_MB_PDF = 10;
export const MAX_MB_SUBIDA = 25;

export const tamanoLegible = (bytes: number): string =>
  bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
