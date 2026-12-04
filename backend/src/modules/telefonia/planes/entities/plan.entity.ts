export interface PlanEntity {
  id: number;
  telefonia_id: number;
  nombre: string;
  costo: number;
  estado: string;
  descripcion?: string | null;
  telefonia_nombre?: string;
  total_lineas?: number;
  created_at?: Date;
  updated_at?: Date;
}
