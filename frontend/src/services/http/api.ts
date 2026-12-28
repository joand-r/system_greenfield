import { API_URL } from '../../config/index';
import { limpiarSesion } from '../auth/sesion';

const getAuthHeaders = () => {
  const token = typeof window !== 'undefined' ? sessionStorage.getItem('token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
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

    const response = await fetch(url, {
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      if (response.status === 401) {
        limpiarSesion();
        window.location.href = '/signin';
        throw new Error('Sesión expirada o no autenticado');
      }
      const error = await response.json().catch(() => ({ message: 'Error en la petición' }));
      throw new Error(error.message || 'Error en la petición');
    }

    const data = await response.json();
    return { data };
  },

  post: async (endpoint: string, body: unknown) => {
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Error en la petición' }));
      throw new Error(error.message || 'Error en la petición');
    }

    const data = await response.json();
    return { data };
  },

  put: async (endpoint: string, body: unknown) => {
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Error en la petición' }));
      throw new Error(error.message || 'Error en la petición');
    }

    const data = await response.json();
    return { data };
  },

  delete: async (endpoint: string) => {
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Error en la petición' }));
      throw new Error(error.message || 'Error en la petición');
    }

    const data = await response.json();
    return { data };
  },
};

export default api;
