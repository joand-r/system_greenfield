import type { Id } from '../types';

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

/** Lo que responde el servidor al subir: el PDF se optimiza sin perder calidad */
export interface ResultadoSubida {
  id: Id;
  tamano_original?: number;
  tamano_final?: number;
  optimizado?: boolean;
  /** Si se subieron fotos: cuántas páginas tiene el PDF resultante */
  paginas?: number;
  /** Se redujo un poco la calidad de las imágenes para que cupiera en el límite */
  calidad_reducida?: boolean;
}

export interface SubirDocumento {
  nombre: string;
  archivo: File;
  /** Si es el acta de una entrega: id de esa actividad */
  actividad_id?: Id;
}

/** Varias fotos que el servidor junta en un solo PDF (una por página, en este orden) */
export interface SubirFotos {
  nombre: string;
  fotos: File[];
  actividad_id?: Id;
}

/** Máximo de fotos por documento y peso de cada una (el servidor las aligera) */
export const MAX_FOTOS = 10;
export const MAX_MB_FOTO = 12;

/** Máximo que se guarda (el PDF ya optimizado) */
export const MAX_MB_PDF = 10;
/** Máximo que se acepta subir; el servidor lo optimiza sin perder calidad */
export const MAX_MB_SUBIDA = 25;

export const tamanoLegible = (bytes: number): string => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
