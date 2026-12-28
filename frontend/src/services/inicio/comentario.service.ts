import api from '../http/api';

export interface ComentarioPayload {
  nombre?: string;
  email?: string;
  mensaje: string;
  sitio?: string;
}

export const comentarioService = {
  enviar: async (datos: ComentarioPayload): Promise<{ ok: boolean }> => {
    const response = await api.post('/comentarios', datos);
    return response.data;
  },
};
