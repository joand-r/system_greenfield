import api from './api';
import { guardarSesion, limpiarSesion, actualizarUsuarioGuardado } from './sesion';
export { limpiarSesion, restaurarSesionRecordada } from './sesion';

export const authService = {
  /** `identificador`: usuario o correo (cualquiera de los dos); `password`: la contraseña */
  login: async (identificador: string, password: string, recordar = false) => {
    const response = await api.post('/auth/login', { identificador, password });
    guardarSesion(response.data, recordar);
    return response.data;
  },

  /** Cambio obligatorio de la clave temporal: la persona elige su contraseña nueva */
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
