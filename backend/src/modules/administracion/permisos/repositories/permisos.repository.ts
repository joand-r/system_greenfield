import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';

export interface ModuloInfo {
  id: number;
  clave: string;
  nombre: string;
  descripcion: string | null;
  ruta: string;
  grupo: string;
  orden: number;
}

export interface RolConUsuarios {
  id: number;
  nombre: string;
  descripcion: string | null;
  es_sistema: boolean;
  usuarios: number;
}

export interface RolBasico {
  id: number;
  nombre: string;
  es_sistema?: boolean;
}

export interface RolCreado {
  id: number;
  nombre: string;
  descripcion: string | null;
  es_sistema: boolean;
}

export interface PermisoRol {
  rol_id: number;
  modulo_id: number;
  acceso: boolean;
}

export interface PermisoEfectivo {
  clave: string;
  acceso: boolean;
  origen: string;
}

export interface UsuarioBuscado {
  id: number;
  nombre: string;
  email: string;
  rol: string | null;
}

export interface UsuarioConRol {
  id: number;
  nombre: string;
  email: string;
  rol_id: number | null;
  rol: string | null;
}

export interface ModuloBasico {
  id: number;
  clave: string;
  nombre: string;
}

@Injectable()
export class PermisosRepository {
  constructor(private readonly db: DatabaseService) {}

  async tieneAcceso(usuarioId: number, clave: string): Promise<boolean> {
    const r = await this.db.query('SELECT fn_tiene_acceso($1, $2) AS ok', [usuarioId, clave]);
    return r.rows[0]?.ok === true;
  }

  async clavesDeUsuario(usuarioId: number): Promise<string[]> {
    const r = await this.db.query<{ clave: string }>('SELECT clave FROM fn_modulos_usuario($1)', [usuarioId]);
    return r.rows.map((x) => x.clave);
  }

  async listarModulos(): Promise<ModuloInfo[]> {
    const r = await this.db.query<ModuloInfo>(
      'SELECT id, clave, nombre, descripcion, ruta, grupo, orden FROM modulo WHERE activo ORDER BY orden, id',
    );
    return r.rows;
  }

  async listarRolesConUsuarios(): Promise<RolConUsuarios[]> {
    const r = await this.db.query<RolConUsuarios>(
      `SELECT r.id, r.nombre, r.descripcion, r.es_sistema,
              (SELECT COUNT(*) FROM usuario u WHERE u.rol_id = r.id)::int AS usuarios
         FROM roles r ORDER BY r.es_sistema DESC, r.nombre`,
    );
    return r.rows;
  }

  async listarPermisosDeRoles(): Promise<PermisoRol[]> {
    const r = await this.db.query<PermisoRol>('SELECT rol_id, modulo_id, acceso FROM rol_modulo');
    return r.rows;
  }

  async buscarUsuarios(patron: string): Promise<UsuarioBuscado[]> {
    const r = await this.db.query<UsuarioBuscado>(
      `SELECT u.id, u.nombre, COALESCE(u.email, u.usuario) AS email, r.nombre AS rol
         FROM usuario u LEFT JOIN roles r ON r.id = u.rol_id
        WHERE u.nombre ILIKE $1 OR u.email ILIKE $1 OR u.usuario ILIKE $1
        ORDER BY u.nombre LIMIT 8`,
      [patron],
    );
    return r.rows;
  }

  async usuarioConRol(usuarioId: number): Promise<UsuarioConRol | undefined> {
    const r = await this.db.query<UsuarioConRol>(
      `SELECT u.id, u.nombre, COALESCE(u.email, u.usuario) AS email, u.rol_id, r.nombre AS rol
         FROM usuario u LEFT JOIN roles r ON r.id = u.rol_id WHERE u.id = $1`,
      [usuarioId],
    );
    return r.rows[0];
  }

  async listarPermisosEfectivos(usuarioId: number): Promise<PermisoEfectivo[]> {
    const r = await this.db.query<PermisoEfectivo>(
      'SELECT clave, acceso, origen FROM v_permisos_efectivos WHERE usuario_id = $1',
      [usuarioId],
    );
    return r.rows;
  }

  async moduloActivoPorClave(clave: string): Promise<ModuloBasico | undefined> {
    const r = await this.db.query<ModuloBasico>('SELECT id, clave, nombre FROM modulo WHERE clave = $1 AND activo', [
      clave,
    ]);
    return r.rows[0];
  }

  async rolPorId(rolId: number): Promise<RolBasico | undefined> {
    const r = await this.db.query<RolBasico>('SELECT id, nombre, es_sistema FROM roles WHERE id = $1', [rolId]);
    return r.rows[0];
  }

  async accesoDeRol(rolId: number, moduloId: number): Promise<boolean | undefined> {
    const r = await this.db.query<{ acceso: boolean }>(
      'SELECT acceso FROM rol_modulo WHERE rol_id=$1 AND modulo_id=$2',
      [rolId, moduloId],
    );
    return r.rows[0]?.acceso;
  }

  async guardarAccesoDeRol(rolId: number, moduloId: number, acceso: boolean): Promise<void> {
    await this.db.query(
      `INSERT INTO rol_modulo (rol_id, modulo_id, acceso) VALUES ($1,$2,$3)
       ON CONFLICT (rol_id, modulo_id) DO UPDATE SET acceso = EXCLUDED.acceso`,
      [rolId, moduloId, acceso],
    );
  }

  async usuarioConNombreDeRol(
    usuarioId: number,
  ): Promise<{ id: number; email: string; rol: string | null } | undefined> {
    const r = await this.db.query(
      'SELECT u.id, COALESCE(u.email, u.usuario) AS email, r.nombre AS rol FROM usuario u LEFT JOIN roles r ON r.id = u.rol_id WHERE u.id = $1',
      [usuarioId],
    );
    return r.rows[0];
  }

  async quitarAccesoDeUsuario(usuarioId: number, moduloId: number): Promise<void> {
    await this.db.query('DELETE FROM usuario_modulo WHERE usuario_id=$1 AND modulo_id=$2', [usuarioId, moduloId]);
  }

  async guardarAccesoDeUsuario(usuarioId: number, moduloId: number, acceso: boolean, actorId: number): Promise<void> {
    await this.db.query(
      `INSERT INTO usuario_modulo (usuario_id, modulo_id, acceso, updated_by) VALUES ($1,$2,$3,$4)
       ON CONFLICT (usuario_id, modulo_id) DO UPDATE SET acceso = EXCLUDED.acceso, updated_by = EXCLUDED.updated_by`,
      [usuarioId, moduloId, acceso, actorId],
    );
  }

  async existeRolConNombre(nombre: string): Promise<boolean> {
    const r = await this.db.query('SELECT 1 FROM roles WHERE LOWER(nombre) = LOWER($1)', [nombre]);
    return r.rows.length > 0;
  }

  async insertarRol(nombre: string, descripcion: string | null): Promise<RolCreado> {
    const r = await this.db.query<RolCreado>(
      'INSERT INTO roles (nombre, descripcion) VALUES ($1, $2) RETURNING id, nombre, descripcion, es_sistema',
      [nombre, descripcion],
    );
    return r.rows[0];
  }

  async copiarPermisosDeRol(origenId: number, destinoId: number): Promise<void> {
    await this.db.query(
      `UPDATE rol_modulo n SET acceso = o.acceso
         FROM rol_modulo o WHERE o.rol_id = $1 AND n.rol_id = $2 AND n.modulo_id = o.modulo_id`,
      [origenId, destinoId],
    );
  }

  async contarUsuariosDeRol(rolId: number): Promise<number> {
    const r = await this.db.query<{ n: number }>('SELECT COUNT(*)::int AS n FROM usuario WHERE rol_id = $1', [rolId]);
    return r.rows[0].n;
  }

  async eliminarRol(rolId: number): Promise<void> {
    await this.db.query('DELETE FROM roles WHERE id = $1', [rolId]);
  }
}
