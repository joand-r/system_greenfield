import api from '../api';

export type TipoLugar = 'VIVIENDA' | 'OFICINA' | 'ALMACEN' | 'CENTER' | 'PROPIEDAD';

export interface Lugar {
  id: number;
  nombre: string;
  inicial: string;
  tipo: TipoLugar | string;
  total_activos?: number;
  // Datos del center (solo si tipo = CENTER)
  zona?: string | null;
  superficie_ha?: number | null;
  suelo?: string | null;
  gps_lat?: number | null;
  gps_lng?: number | null;
  descripcion?: string | null;
  responsable_id?: number | null;
  responsable_nombre?: string | null;
  created_at?: string;
  updated_at?: string;
}

export const getNombreTipoLugar = (tipo: TipoLugar | string): string => {
  switch (tipo) {
    case 'VIVIENDA':
      return 'Vivienda';
    case 'OFICINA':
      return 'Oficina';
    case 'ALMACEN':
      return 'Almacén';
    case 'CENTER':
      return 'Center';
    case 'PROPIEDAD':
      return 'Propiedad';
    default:
      return tipo || '';
  }
};

export const lugarService = {
  getAll: async (tipo?: string): Promise<Lugar[]> => {
    const response = await api.get('/lugares', { params: tipo ? { tipo } : undefined });
    return response.data;
  },

  getById: async (id: number): Promise<Lugar> => {
    const response = await api.get(`/lugares/${id}`);
    return response.data;
  },

  create: async (datos: Omit<Lugar, 'id'> | Partial<Lugar>): Promise<Lugar> => {
    const response = await api.post('/lugares', datos);
    return response.data;
  },

  update: async (id: number, datos: Partial<Lugar>): Promise<Lugar> => {
    const response = await api.put(`/lugares/${id}`, datos);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    const response = await api.delete(`/lugares/${id}`);
    return response.data;
  },

  // Alias en español para compatibilidad
  obtenerTodos: async (tipo?: string): Promise<Lugar[]> => {
    return lugarService.getAll(tipo);
  },

  obtenerPorId: async (id: number): Promise<Lugar> => {
    return lugarService.getById(id);
  },

  crear: async (datos: Omit<Lugar, 'id'> | Partial<Lugar>): Promise<Lugar> => {
    return lugarService.create(datos);
  },

  actualizar: async (id: number, datos: Partial<Lugar>): Promise<Lugar> => {
    return lugarService.update(id, datos);
  },

  eliminar: async (id: number): Promise<void> => {
    return lugarService.delete(id);
  },
};

export default lugarService;
