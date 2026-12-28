import api from '../http/api';
import { guardarSesion, limpiarSesion, actualizarUsuarioGuardado } from './sesion';
export { limpiarSesion, restaurarSesionRecordada } from './sesion';

export const authService = {
  login: async (identificador: string, password: string, recordar = false) => {
    const response = await api.post('/auth/login', { identificador, password });
    guardarSesion(response.data, recordar);
    return response.data;
  },

  cambiarClave: async (nueva: string): Promise<void> => {
    await api.post('/auth/cambiar-clave', { nueva });
    actualizarUsuarioGuardado((await api.get('/auth/me')).data);
  },

  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  logout: () => limpiarSesion(),
};
