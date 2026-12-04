import api from '../api';

export type EstadoOrg = 'ACTIVO' | 'INACTIVO';

export interface Cargo {
  id: number;
  departamento_id: number;
  nombre: string;
  estado: EstadoOrg;
  total_personal: number;
}

export interface Departamento {
  id: number;
  nombre: string;
  estado: EstadoOrg;
  total_personal: number;
  cargos: Cargo[];
}

const dato = (res: any) => res.data?.data ?? res.data;

export const organizacionService = {
  getAll: async (): Promise<Departamento[]> => dato(await api.get('/organizacion')) || [],
  crearDepartamento: async (nombre: string) => dato(await api.post('/organizacion/departamentos', { nombre })),
  actualizarDepartamento: async (id: number, nombre: string, estado?: EstadoOrg) =>
    dato(await api.put(`/organizacion/departamentos/${id}`, { nombre, estado })),
  eliminarDepartamento: async (id: number) => (await api.delete(`/organizacion/departamentos/${id}`)).data,
  crearCargo: async (departamento_id: number, nombre: string) =>
    dato(await api.post('/organizacion/cargos', { departamento_id, nombre })),
  actualizarCargo: async (id: number, nombre: string, estado?: EstadoOrg, departamento_id?: number) =>
    dato(await api.put(`/organizacion/cargos/${id}`, { nombre, estado, departamento_id })),
  eliminarCargo: async (id: number) => (await api.delete(`/organizacion/cargos/${id}`)).data,
};
