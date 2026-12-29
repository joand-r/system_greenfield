import { API_URL } from '../../config/index';
import { limpiarSesion } from '../auth/sesion';
import { kvGuardar, kvLeer } from '../../offline/db';
import { enLinea, SIN_DATOS_GUARDADOS } from '../../offline/conexion';

const getAuthHeaders = () => {
  const token = typeof window !== 'undefined' ? sessionStorage.getItem('token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

interface OpcionesEnvio {
  headers?: Record<string, string>;
  timeoutMs?: number;
}

const errorDe = async (response: Response): Promise<Error> => {
  const cuerpo = await response.json().catch(() => ({ message: 'Error en la petición' }));
  return Object.assign(new Error(cuerpo.message || 'Error en la petición'), { status: response.status });
};

const MAX_GUARDADO = 1_500_000;
const SIN_CONEXION = 'Sin conexión. Esta acción necesita internet.';

const llaveGet = (url: string) => {
  try {
    const id = Number(JSON.parse(sessionStorage.getItem('user') || 'null')?.id) || 0;
    return `get:${id}:${url}`;
  } catch {
    return `get:0:${url}`;
  }
};

const guardado = async (llave: string) => {
  const g = await kvLeer<unknown>(llave).catch(() => null);
  return g ? { data: g.valor } : null;
};

const exigirConexion = () => {
  if (!enLinea()) throw Object.assign(new Error(SIN_CONEXION), { status: 0 });
};

export const api = {
  get: async (endpoint: string, options?: { params?: Record<string, unknown> }) => {
    let url = `${API_URL}${endpoint}`;

    if (options?.params) {
      const queryParams = new URLSearchParams();
      Object.entries(options.params).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== '') {
          queryParams.append(key, String(value));
        }
      });
      const queryString = queryParams.toString();
      if (queryString) {
        url += `?${queryString}`;
      }
    }

    const llave = llaveGet(url);
    if (!enLinea()) {
      const g = await guardado(llave);
      if (g) return g;
      throw new Error(SIN_DATOS_GUARDADOS);
    }

    let response: Response;
    try {
      response = await fetch(url, { headers: getAuthHeaders() });
    } catch (causa) {
      const g = await guardado(llave);
      if (g) return g;
      throw causa;
    }

    if (!response.ok) {
      if (response.status === 401) {
        limpiarSesion();
        window.location.href = '/signin';
        throw new Error('Sesión expirada o no autenticado');
      }
      throw await errorDe(response);
    }

    const texto = await response.text();
    const data = JSON.parse(texto);
    if (texto.length < MAX_GUARDADO) kvGuardar(llave, data).catch(() => undefined);
    return { data };
  },

  post: async (endpoint: string, body: unknown, opciones?: OpcionesEnvio) => {
    exigirConexion();
    const control = opciones?.timeoutMs ? new AbortController() : undefined;
    const reloj = control ? setTimeout(() => control.abort(), opciones?.timeoutMs) : undefined;
    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { ...getAuthHeaders(), ...opciones?.headers },
        body: JSON.stringify(body),
        signal: control?.signal,
      });

      if (!response.ok) throw await errorDe(response);

      const data = await response.json();
      return { data };
    } finally {
      if (reloj) clearTimeout(reloj);
    }
  },

  put: async (endpoint: string, body: unknown) => {
    exigirConexion();
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(body),
    });

    if (!response.ok) throw await errorDe(response);

    const data = await response.json();
    return { data };
  },

  delete: async (endpoint: string) => {
    exigirConexion();
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });

    if (!response.ok) throw await errorDe(response);

    const data = await response.json();
    return { data };
  },
};

export default api;
