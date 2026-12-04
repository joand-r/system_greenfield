import api from '../api';

export interface BitacoraEntry {
  id: number;
  accion: string;
  tabla_afectada: string;
  registro_id: number;
  datos_anteriores: any;
  datos_nuevos: any;
  ip_usuario: string | null;
  fecha: string;
  usuario_nombre: string | null;
  usuario_email: string | null;
  usuario_rol: string | null;
}

export interface BitacoraResponse {
  total: number;
  registros: BitacoraEntry[];
}

export interface BitacoraStats {
  total: number;
  ultimas_24h: number;
  por_accion: { accion: string; total: string }[];
  por_tabla: { tabla_afectada: string; total: string }[];
}

export interface BackupInfo {
  config: {
    schedule: string;
    destino: string;
    formato: string;
    retencion: string;
  };
  base_de_datos: {
    nombre: string;
    tamaño_total: string;
    tablas: { table_name: string; size: string; columnas: string }[];
  };
}

export interface UsuarioAdmin {
  id: number;
  nombre: string;
  email?: string | null;
  /** Usuario con el que entra quien no tiene correo (comerciales) */
  usuario?: string | null;
  bloqueado?: boolean;
  rol: string;
  /** Persona de Personal a la que está vinculado el usuario (opcional) */
  personal_id?: number | null;
  personal_nombre?: string | null;
  created_at: string;
}

/** Persona de Personal que se puede vincular a un usuario */
export interface PersonalVinculable {
  id: number;
  nombre: string;
  cargo?: string | null;
  departamento?: string | null;
  ci?: string | null;
  /** Usuario que ya la tiene vinculada (null = libre) */
  usuario_id?: number | null;
}

export interface ModuloPermiso {
  id: number;
  clave: string;
  nombre: string;
  descripcion: string | null;
  ruta: string;
  grupo: string;
  orden: number;
}

export interface RolPermisos {
  id: number | string;
  nombre: string;
  descripcion: string | null;
  es_sistema: boolean;
  usuarios: number;
  permisos: Record<string, boolean>;
}

export interface UsuarioPermisos {
  id: number | string;
  nombre: string;
  email: string;
  rol: string | null;
  permisos: Record<string, { acceso: boolean; origen: 'sistema' | 'usuario' | 'rol' }>;
}

export const superadminService = {
  getBitacora: async (params?: {
    tabla?: string;
    accion?: string;
    usuario_id?: number;
    limit?: number;
    offset?: number;
  }): Promise<BitacoraResponse> => {
    const response = await api.get('/superadmin/bitacora', { params });
    return response.data?.data || response.data;
  },

  obtenerBitacora: async (filtros?: {
    tabla?: string;
    accion?: string;
    usuario_id?: number;
    limit?: number;
    offset?: number;
  }) => {
    const response = await api.get('/superadmin/bitacora', { params: filtros });
    return response.data?.data || response.data;
  },

  getBitacoraStats: async (): Promise<BitacoraStats> => {
    const response = await api.get('/superadmin/bitacora/stats');
    return response.data?.data || response.data;
  },

  obtenerStats: async () => {
    const response = await api.get('/superadmin/bitacora/stats');
    return response.data?.data || response.data;
  },

  getBitacoraTables: async (): Promise<string[]> => {
    const response = await api.get('/superadmin/bitacora/tablas');
    return response.data?.data || response.data;
  },

  obtenerTablas: async () => {
    const response = await api.get('/superadmin/bitacora/tablas');
    return response.data?.data || response.data;
  },

  getBackupsInfo: async (): Promise<BackupInfo> => {
    const response = await api.get('/superadmin/backups/info');
    return response.data?.data || response.data;
  },

  getUsuarios: async (): Promise<UsuarioAdmin[]> => {
    const response = await api.get('/superadmin/usuarios');
    return response.data?.data || response.data;
  },

  obtenerUsuarios: async () => {
    const response = await api.get('/superadmin/usuarios');
    return response.data?.data || response.data;
  },

  crearUsuario: async (data: any): Promise<UsuarioAdmin> => {
    const response = await api.post('/superadmin/usuarios', data);
    return response.data?.data || response.data;
  },

  actualizarUsuario: async (id: number, data: any): Promise<UsuarioAdmin> => {
    const response = await api.put(`/superadmin/usuarios/${id}`, data);
    return response.data?.data || response.data;
  },

  eliminarUsuario: async (id: number): Promise<any> => {
    const response = await api.delete(`/superadmin/usuarios/${id}`);
    return response.data?.data || response.data;
  },

  getPersonal: async (): Promise<PersonalVinculable[]> => {
    const response = await api.get('/superadmin/personal');
    return response.data?.data || response.data;
  },

  getRoles: async (): Promise<any[]> => {
    const response = await api.get('/superadmin/roles');
    return response.data?.data || response.data;
  },

  obtenerRoles: async () => {
    const response = await api.get('/superadmin/roles');
    return response.data?.data || response.data;
  },

  // ── Matriz de permisos ──
  getMatrizRoles: async (): Promise<{ modulos: ModuloPermiso[]; roles: RolPermisos[] }> => {
    const response = await api.get('/superadmin/permisos/roles');
    return response.data?.data || response.data;
  },

  /** Busca usuarios por nombre o correo (máx. 8). No carga la lista completa. */
  buscarUsuariosPermisos: async (q: string): Promise<{ id: number | string; nombre: string; email: string; rol: string | null }[]> => {
    const response = await api.get('/superadmin/permisos/usuarios', { params: { q } });
    return response.data?.data || response.data;
  },

  getMatrizUsuario: async (id: number | string): Promise<{ modulos: ModuloPermiso[]; usuario: UsuarioPermisos }> => {
    const response = await api.get(`/superadmin/permisos/usuarios/${id}`);
    return response.data?.data || response.data;
  },

  setPermisoRol: async (rolId: number | string, clave: string, acceso: boolean) => {
    const response = await api.put(`/superadmin/permisos/roles/${rolId}/${clave}`, { acceso });
    return response.data;
  },

  /** acceso null = quitar la excepción y volver a heredar del rol */
  setPermisoUsuario: async (usuarioId: number | string, clave: string, acceso: boolean | null) => {
    const response = await api.put(`/superadmin/permisos/usuarios/${usuarioId}/${clave}`, { acceso });
    return response.data;
  },

  crearRol: async (data: { nombre: string; descripcion?: string; copiar_de?: number | string }) => {
    const response = await api.post('/superadmin/permisos/roles', data);
    return response.data;
  },

  eliminarRol: async (rolId: number | string) => {
    const response = await api.delete(`/superadmin/permisos/roles/${rolId}`);
    return response.data;
  },
};
