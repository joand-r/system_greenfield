import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';

export interface ModuloInfo {
  id: number;
  clave: string;
  nombre: string;
  descripcion: string | null;
  ruta: string;
  grupo: string;
  orden: number;
}

/** Lógica de permisos por módulo. La regla vive en la BD (fn_tiene_acceso, v_permisos_efectivos). */
@Injectable()
export class PermisosService {
  constructor(
    private readonly db: DatabaseService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async tieneAcceso(usuarioId: number, clave: string): Promise<boolean> {
    const r = await this.db.query('SELECT fn_tiene_acceso($1, $2) AS ok', [usuarioId, clave]);
    return r.rows[0]?.ok === true;
  }

  /** Claves de los módulos a los que el usuario puede ingresar. */
  async clavesDeUsuario(usuarioId: number): Promise<string[]> {
    const r = await this.db.query('SELECT clave FROM fn_modulos_usuario($1)', [usuarioId]);
    return r.rows.map((x: any) => x.clave);
  }

  async listarModulos(): Promise<ModuloInfo[]> {
    const r = await this.db.query(
      'SELECT id, clave, nombre, descripcion, ruta, grupo, orden FROM modulo WHERE activo ORDER BY orden, id',
    );
    return r.rows;
  }

  /** Matriz de roles: una fila por rol con { clave: acceso }. */
  async matrizRoles() {
    const [roles, modulos, permisos] = await Promise.all([
      this.db.query(
        `SELECT r.id, r.nombre, r.descripcion, r.es_sistema,
                (SELECT COUNT(*) FROM usuario u WHERE u.rol_id = r.id)::int AS usuarios
           FROM roles r ORDER BY r.es_sistema DESC, r.nombre`,
      ),
      this.listarModulos(),
      this.db.query('SELECT rol_id, modulo_id, acceso FROM rol_modulo'),
    ]);
    return {
      modulos,
      roles: roles.rows.map((r: any) => ({
        ...r,
        permisos: Object.fromEntries(
          modulos.map((m) => [
            m.clave,
            r.nombre === 'Administrador'
              ? true
              : permisos.rows.find((p: any) => p.rol_id === r.id && p.modulo_id === m.id)?.acceso ?? false,
          ]),
        ),
      })),
    };
  }

  /** Búsqueda de usuarios por nombre o correo (máx. 8): no se carga la lista completa. */
  async buscarUsuarios(q: string) {
    const t = (q || '').trim();
    if (t.length < 2) return [];
    const r = await this.db.query(
      `SELECT u.id, u.nombre, COALESCE(u.email, u.usuario) AS email, r.nombre AS rol
         FROM usuario u LEFT JOIN roles r ON r.id = u.rol_id
        WHERE u.nombre ILIKE $1 OR u.email ILIKE $1 OR u.usuario ILIKE $1
        ORDER BY u.nombre LIMIT 8`,
      [`%${t}%`],
    );
    return r.rows;
  }

  /** Matriz de UN usuario: permiso efectivo + origen (sistema | usuario | rol) por módulo. */
  async matrizUsuario(usuarioId: number) {
    const [u, modulos, efectivos] = await Promise.all([
      this.db.query(
        `SELECT u.id, u.nombre, COALESCE(u.email, u.usuario) AS email, u.rol_id, r.nombre AS rol
           FROM usuario u LEFT JOIN roles r ON r.id = u.rol_id WHERE u.id = $1`,
        [usuarioId],
      ),
      this.listarModulos(),
      this.db.query('SELECT clave, acceso, origen FROM v_permisos_efectivos WHERE usuario_id = $1', [usuarioId]),
    ]);
    if (!u.rows[0]) throw new NotFoundException('Usuario no encontrado');
    return {
      modulos,
      usuario: {
        ...u.rows[0],
        permisos: Object.fromEntries(
          modulos.map((m) => {
            const e = efectivos.rows.find((x: any) => x.clave === m.clave);
            return [m.clave, { acceso: e?.acceso ?? false, origen: e?.origen ?? 'rol' }];
          }),
        ),
      },
    };
  }

  private async moduloPorClave(clave: string) {
    const r = await this.db.query('SELECT id, clave, nombre FROM modulo WHERE clave = $1 AND activo', [clave]);
    if (!r.rows[0]) throw new NotFoundException(`El módulo "${clave}" no existe`);
    return r.rows[0];
  }

  async fijarPermisoRol(rolId: number, clave: string, acceso: boolean, actorId: number, ip?: string) {
    const rol = (await this.db.query('SELECT id, nombre FROM roles WHERE id = $1', [rolId])).rows[0];
    if (!rol) throw new NotFoundException('Rol no encontrado');
    if (rol.nombre === 'Administrador') {
      throw new BadRequestException('El rol Administrador siempre tiene acceso a todos los módulos');
    }
    if (clave === 'superadmin') throw new BadRequestException('El panel Superadmin es solo para Administrador');
    const mod = await this.moduloPorClave(clave);
    const antes = (await this.db.query('SELECT acceso FROM rol_modulo WHERE rol_id=$1 AND modulo_id=$2', [rolId, mod.id])).rows[0];
    await this.db.query(
      `INSERT INTO rol_modulo (rol_id, modulo_id, acceso) VALUES ($1,$2,$3)
       ON CONFLICT (rol_id, modulo_id) DO UPDATE SET acceso = EXCLUDED.acceso`,
      [rolId, mod.id, acceso],
    );
    await this.auditoria.registrar(this.db, {
      usuario_id: actorId, accion: 'PERMISO_ROL', tabla_afectada: 'rol_modulo', registro_id: rolId,
      datos_anteriores: { rol: rol.nombre, modulo: clave, acceso: antes?.acceso ?? false },
      datos_nuevos: { rol: rol.nombre, modulo: clave, acceso }, ip_usuario: ip,
    });
    return { rol_id: rolId, clave, acceso };
  }

  /** acceso = true | false fija una excepción; null la quita y vuelve a heredar del rol. */
  async fijarPermisoUsuario(usuarioId: number, clave: string, acceso: boolean | null, actorId: number, ip?: string) {
    const u = (await this.db.query(
      'SELECT u.id, COALESCE(u.email, u.usuario) AS email, r.nombre AS rol FROM usuario u LEFT JOIN roles r ON r.id = u.rol_id WHERE u.id = $1',
      [usuarioId],
    )).rows[0];
    if (!u) throw new NotFoundException('Usuario no encontrado');
    if (u.rol === 'Administrador') {
      throw new BadRequestException('Un Administrador siempre tiene acceso a todos los módulos');
    }
    const mod = await this.moduloPorClave(clave);
    if (acceso === null) {
      await this.db.query('DELETE FROM usuario_modulo WHERE usuario_id=$1 AND modulo_id=$2', [usuarioId, mod.id]);
    } else {
      await this.db.query(
        `INSERT INTO usuario_modulo (usuario_id, modulo_id, acceso, updated_by) VALUES ($1,$2,$3,$4)
         ON CONFLICT (usuario_id, modulo_id) DO UPDATE SET acceso = EXCLUDED.acceso, updated_by = EXCLUDED.updated_by`,
        [usuarioId, mod.id, acceso, actorId],
      );
    }
    await this.auditoria.registrar(this.db, {
      usuario_id: actorId, accion: 'PERMISO_USUARIO', tabla_afectada: 'usuario_modulo', registro_id: usuarioId,
      datos_nuevos: { usuario: u.email, modulo: clave, acceso: acceso === null ? 'hereda del rol' : acceso }, ip_usuario: ip,
    });
    return { usuario_id: usuarioId, clave, acceso };
  }

  async crearRol(nombre: string, descripcion: string | undefined, copiarDe: number | undefined, actorId: number, ip?: string) {
    nombre = (nombre || '').trim();
    if (nombre.length < 2) throw new BadRequestException('El nombre del rol es requerido');
    const existe = await this.db.query('SELECT 1 FROM roles WHERE LOWER(nombre) = LOWER($1)', [nombre]);
    if (existe.rows.length) throw new BadRequestException('Ya existe un rol con ese nombre');
    const rol = (await this.db.query(
      'INSERT INTO roles (nombre, descripcion) VALUES ($1, $2) RETURNING id, nombre, descripcion, es_sistema',
      [nombre, descripcion?.trim() || null],
    )).rows[0];
    if (copiarDe) {
      await this.db.query(
        `UPDATE rol_modulo n SET acceso = o.acceso
           FROM rol_modulo o WHERE o.rol_id = $1 AND n.rol_id = $2 AND n.modulo_id = o.modulo_id`,
        [copiarDe, rol.id],
      );
    }
    await this.auditoria.registrar(this.db, {
      usuario_id: actorId, accion: 'CREAR', tabla_afectada: 'roles', registro_id: rol.id, datos_nuevos: rol, ip_usuario: ip,
    });
    return rol;
  }

  async eliminarRol(rolId: number, actorId: number, ip?: string) {
    const rol = (await this.db.query('SELECT id, nombre, es_sistema FROM roles WHERE id = $1', [rolId])).rows[0];
    if (!rol) throw new NotFoundException('Rol no encontrado');
    if (rol.es_sistema) throw new BadRequestException('Los roles del sistema no se pueden eliminar');
    const usados = (await this.db.query('SELECT COUNT(*)::int AS n FROM usuario WHERE rol_id = $1', [rolId])).rows[0].n;
    if (usados > 0) throw new BadRequestException(`El rol tiene ${usados} usuario(s) asignado(s). Cámbialos de rol primero`);
    await this.db.query('DELETE FROM roles WHERE id = $1', [rolId]);
    await this.auditoria.registrar(this.db, {
      usuario_id: actorId, accion: 'ELIMINAR', tabla_afectada: 'roles', registro_id: rolId, datos_anteriores: rol, ip_usuario: ip,
    });
    return { message: 'Rol eliminado' };
  }
}
