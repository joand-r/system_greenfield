import api from '../api';

export interface Movimiento {
  id: number;
  codigo_movimiento?: string;
  activo_id: number;
  activo_codigo?: string;
  activo_nombre?: string;
  tipo_movimiento?: string;
  lugar_origen_id?: number;
  lugar_origen_nombre?: string;
  lugar_destino_id?: number | null;
  lugar_destino_nombre?: string | null;
  motivo?: string;
  responsable?: string;
  estado?: string;
  fecha_movimiento?: string;
  observaciones?: string | null;
  nuevo_activo_id?: number | null;
  nuevo_activo_codigo?: string;
  nuevo_activo_nombre?: string;
  created_at: string;
}

export interface RegistrarMovimientoDTO {
  activo_id: number;
  tipo_movimiento?: string;
  lugar_origen_id?: number;
  lugar_destino_id?: number | null;
  motivo?: string;
  responsable?: string;
  estado?: string;
}

export const movimientoService = {
  getAll: async (params?: { activo_id?: number }): Promise<Movimiento[]> => {
    const response = await api.get('/movimientos', { params });
    return response.data;
  },

  getById: async (id: number): Promise<Movimiento> => {
    const response = await api.get(`/movimientos/${id}`);
    return response.data;
  },

  create: async (datos: RegistrarMovimientoDTO): Promise<Movimiento> => {
    const response = await api.post('/movimientos', datos);
    return response.data;
  },

  // Alias en español
  obtenerMovimientos: async (activoId?: number): Promise<Movimiento[]> => {
    return movimientoService.getAll(activoId ? { activo_id: activoId } : undefined);
  },

  obtenerPorId: async (id: number): Promise<Movimiento> => {
    return movimientoService.getById(id);
  },

  registrarMovimiento: async (datos: RegistrarMovimientoDTO): Promise<Movimiento> => {
    return movimientoService.create(datos);
  },
};

export default movimientoService;
