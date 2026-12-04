import api from './api';
import { guardarSesion, limpiarSesion, actualizarUsuarioGuardado } from './sesion';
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

  /** Cambio obligatorio de la clave temporal: la persona elige su PIN (o contraseña) nuevo */
  cambiarClave: async (nueva: string): Promise<void> => {
    await api.post('/auth/cambiar-clave', { nueva });
    // Se refresca el usuario guardado para que ya no figure con clave temporal
    actualizarUsuarioGuardado((await api.get('/auth/me')).data);
  },

  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  logout: () => limpiarSesion(),
};
