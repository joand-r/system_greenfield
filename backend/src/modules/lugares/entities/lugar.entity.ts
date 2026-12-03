export type TipoLugar = 'VIVIENDA' | 'OFICINA' | 'ALMACEN' | 'CENTER' | 'PROPIEDAD';

export interface LugarEntity {
  id: number;
  nombre: string;
  inicial: string;
  tipo: TipoLugar;
  created_at?: Date;
  updated_at?: Date;
  // Datos del center (solo si tipo = CENTER)
  zona?: string | null;
  superficie_ha?: number | null;
  suelo?: string | null;
  gps_lat?: number | null;
  gps_lng?: number | null;
  descripcion?: string | null;
  responsable_id?: number | null;
  responsable_nombre?: string | null;
}
