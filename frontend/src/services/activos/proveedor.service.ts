import api from '../api';

export interface Proveedor {
  id: number;
  nombre: string;
  nit: string | null;
  es_fabricante?: boolean;
  es_comercializador?: boolean;
  total_activos?: number;
  created_at?: string;
  updated_at?: string;
}

export const proveedorService = {
  getAll: async (): Promise<Proveedor[]> => {
    const response = await api.get('/proveedores');
    return response.data;
  },

  getById: async (id: number): Promise<Proveedor> => {
    const response = await api.get(`/proveedores/${id}`);
    return response.data;
  },

  create: async (datos: Omit<Proveedor, 'id'> | Partial<Proveedor>): Promise<Proveedor> => {
    const response = await api.post('/proveedores', datos);
    return response.data;
  },

  update: async (id: number, datos: Partial<Proveedor>): Promise<Proveedor> => {
    const response = await api.put(`/proveedores/${id}`, datos);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    const response = await api.delete(`/proveedores/${id}`);
    return response.data;
  },

  // Alias en español
  obtenerTodos: async (): Promise<Proveedor[]> => {
    return proveedorService.getAll();
  },

  obtenerPorId: async (id: number): Promise<Proveedor> => {
    return proveedorService.getById(id);
  },

  crear: async (datos: Omit<Proveedor, 'id'> | Partial<Proveedor>): Promise<Proveedor> => {
    return proveedorService.create(datos);
  },

  actualizar: async (id: number, datos: Partial<Proveedor>): Promise<Proveedor> => {
    return proveedorService.update(id, datos);
  },

  eliminar: async (id: number): Promise<void> => {
    return proveedorService.delete(id);
  },
};

export default proveedorService;
