import api from '../http/api';
import { datoNoNulo } from '../http/dato';

export type EstadoOrg = 'ACTIVO' | 'INACTIVO';

export interface Cargo {
  id: number;
  departamento_id: number;
  nombre: string;
  estado: EstadoOrg;
  total_personal: number;
  total_externos: number;
}

export interface Departamento {
  id: number;
  nombre: string;
  estado: EstadoOrg;
  total_personal: number;
  total_externos: number;
  cargos: Cargo[];
}

export const organizacionService = {
  getAll: async (): Promise<Departamento[]> => datoNoNulo(await api.get('/organizacion')) || [],
  crearDepartamento: async (nombre: string) => datoNoNulo(await api.post('/organizacion/departamentos', { nombre })),
  actualizarDepartamento: async (id: number, nombre: string, estado?: EstadoOrg) =>
    datoNoNulo(await api.put(`/organizacion/departamentos/${id}`, { nombre, estado })),
  eliminarDepartamento: async (id: number) => (await api.delete(`/organizacion/departamentos/${id}`)).data,
  crearCargo: async (departamento_id: number, nombre: string) =>
    datoNoNulo(await api.post('/organizacion/cargos', { departamento_id, nombre })),
  actualizarCargo: async (id: number, nombre: string, estado?: EstadoOrg, departamento_id?: number) =>
    datoNoNulo(await api.put(`/organizacion/cargos/${id}`, { nombre, estado, departamento_id })),
  eliminarCargo: async (id: number) => (await api.delete(`/organizacion/cargos/${id}`)).data,
};
