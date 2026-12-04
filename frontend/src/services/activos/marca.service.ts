import api from '../api';

export interface Marca {
  id: number;
  nombre: string;
  descripcion?: string | null;
  total_activos?: number;
  created_at?: string;
  updated_at?: string;
}

export const marcaService = {
  getAll: async (): Promise<Marca[]> => {
    const response = await api.get('/marcas');
    return response.data;
  },

  getById: async (id: number): Promise<Marca> => {
    const response = await api.get(`/marcas/${id}`);
    return response.data;
  },

  create: async (datos: Omit<Marca, 'id'> | Partial<Marca>): Promise<Marca> => {
    const response = await api.post('/marcas', datos);
    return response.data;
  },

  update: async (id: number, datos: Partial<Marca>): Promise<Marca> => {
    const response = await api.put(`/marcas/${id}`, datos);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    const response = await api.delete(`/marcas/${id}`);
    return response.data;
  },

  // Alias en español
  obtenerTodos: async (): Promise<Marca[]> => {
    return marcaService.getAll();
  },

  obtenerPorId: async (id: number): Promise<Marca> => {
    return marcaService.getById(id);
  },

  crear: async (datos: Omit<Marca, 'id'> | Partial<Marca>): Promise<Marca> => {
    return marcaService.create(datos);
  },

  actualizar: async (id: number, datos: Partial<Marca>): Promise<Marca> => {
    return marcaService.update(id, datos);
  },

  eliminar: async (id: number): Promise<void> => {
    return marcaService.delete(id);
  },
};

export default marcaService;
