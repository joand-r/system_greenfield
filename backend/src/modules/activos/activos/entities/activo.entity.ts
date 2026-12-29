export type TipoActivo =
  | 'EDIFICACION'
  | 'ELECTRODOMESTICO'
  | 'EQUIPO_CAMPO'
  | 'HERRAMIENTA'
  | 'MUEBLES_OFICINA'
  | 'MUEBLES_HOGAR'
  | 'UTENSILIO_EQUIPAMIENTO'
  | 'EQUIPO_TECNOLOGICO'
  | 'CELULAR'
  | 'VEHICULO'
  | 'MAQUINARIA'
  | 'TERRENO'
  | 'CONTENEDOR'
  | 'EQUIPAMIENTO_ESTACION_SERVICIO'
  | 'EQUIPAMIENTO_VEHICULO';

export type EstadoActivo =
  | 'NUEVO'
  | 'USADO'
  | 'DISPONIBLE'
  | 'DANADO'
  | 'DONADO'
  | 'VENDIDO'
  | 'TRANSFERIR'
  | 'ASIGNADO'
  | 'DESUSO'
  | 'REPARADO'
  | 'EXTRAVIADO';

export type ClasificacionActivo = 'FIJO' | 'MENOR' | 'DIVERSO';

export interface ActivoEntity {
  id: number;
  nombre: string;
  tipo_activo: TipoActivo;
  clasificacion?: ClasificacionActivo;
  cantidad?: number;
  codigo: string;
  serie?: string | null;
  imagen?: string | null;
  estado?: EstadoActivo | null;
  descripcion?: string | null;
  fecha_adquision?: string | null;
  lugar_id?: number | null;
  marca_id?: number | null;
  proveedor_id?: number | null;
  lugar_nombre?: string;
  lugar_inicial?: string;
  marca_nombre?: string;
  proveedor_nombre?: string;
  /** Solo vehículos y maquinaria (tabla motorizados) */
  placa?: string | null;
  created_at?: Date;
  updated_at?: Date;
}
