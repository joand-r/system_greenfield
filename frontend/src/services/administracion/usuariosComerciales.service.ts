import api from '../api';

/** Usuario con rol Comercial (nunca incluye contraseñas: el sistema solo guarda su versión cifrada) */
export interface UsuarioComercial {
  id: number;
  nombre: string;
  usuario: string | null;
  email: string | null;
  created_at: string;
  bloqueado: boolean;
  bloqueado_hasta: string | null;
  intentos_fallidos: number;
  personal_nombre: string | null;
  cargo: string | null;
  departamento: string | null;
  vehiculo_placa: string | null;
}

/** Clave nueva: el servidor la entrega UNA sola vez */
export interface ClaveNueva {
  id: number;
  nombre: string;
  usuario: string | null;
  email: string | null;
  tipo: 'PIN' | 'CONTRASEÑA';
  clave: string;
}

export const usuariosComercialesService = {
  listar: async (): Promise<UsuarioComercial[]> => {
    const response = await api.get('/usuarios-comerciales');
    return response.data;
  },

  restablecerClave: async (id: number): Promise<ClaveNueva> => {
    const response = await api.post(`/usuarios-comerciales/${id}/restablecer-clave`, {});
    return response.data;
  },

  desbloquear: async (id: number): Promise<void> => {
    await api.post(`/usuarios-comerciales/${id}/desbloquear`, {});
  },
};

export default usuariosComercialesService;
