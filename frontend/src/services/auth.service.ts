import api from './api';
import { guardarSesion, limpiarSesion } from './sesion';
export { limpiarSesion, restaurarSesionRecordada } from './sesion';

export const authService = {
  /** Paso 1: ¿existe ese correo o usuario? y qué clave pide (contraseña o PIN) */
  identificar: async (identificador: string): Promise<{ tipo: 'PASSWORD' | 'PIN'; nombre: string }> => {
    const response = await api.post('/auth/identificar', { identificador });
    return response.data?.data ?? response.data;
  },

  /** `identificador`: correo (administrativos) o usuario (comerciales); `password`: contraseña o PIN */
  login: async (identificador: string, password: string, recordar = false) => {
    const response = await api.post('/auth/login', { identificador, password });
    guardarSesion(response.data, recordar);
    return response.data;
  },

  register: async (nombre: string, email: string, password: string, rol: string = 'Operadora') => {
    const response = await api.post('/auth/register', { nombre, email, password, rol });
    guardarSesion(response.data, false);
    return response.data;
  },

  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  logout: () => limpiarSesion(),
};
