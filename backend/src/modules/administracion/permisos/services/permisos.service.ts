import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';
import { ModuloBasico, ModuloInfo, PermisosRepository } from '../repositories/permisos.repository';

export type { ModuloInfo } from '../repositories/permisos.repository';

@Injectable()
export class PermisosService {
  constructor(
    private readonly repo: PermisosRepository,
    private readonly db: DatabaseService,
    private readonly auditoria: AuditoriaService,
  ) {}

  tieneAcceso(usuarioId: number, clave: string): Promise<boolean> {
    return this.repo.tieneAcceso(usuarioId, clave);
  }

  clavesDeUsuario(usuarioId: number): Promise<string[]> {
    return this.repo.clavesDeUsuario(usuarioId);
  }

  listarModulos(): Promise<ModuloInfo[]> {
    return this.repo.listarModulos();
  }

  async matrizRoles() {
    const [roles, modulos, permisos] = await Promise.all([
      this.repo.listarRolesConUsuarios(),
      this.repo.listarModulos(),
      this.repo.listarPermisosDeRoles(),
    ]);
    return {
      modulos,
      roles: roles.map((r) => ({
        ...r,
        permisos: Object.fromEntries(
          modulos.map((m) => [
            m.clave,
            r.nombre === 'Administrador'
              ? true
              : (permisos.find((p) => p.rol_id === r.id && p.modulo_id === m.id)?.acceso ?? false),
          ]),
        ),
      })),
    };
  }

  async buscarUsuarios(q: string) {
    const t = (q || '').trim();
    if (t.length < 2) return [];
    return this.repo.buscarUsuarios(`%${t}%`);
  }

  async matrizUsuario(usuarioId: number) {
    const [usuario, modulos, efectivos] = await Promise.all([
      this.repo.usuarioConRol(usuarioId),
      this.repo.listarModulos(),
      this.repo.listarPermisosEfectivos(usuarioId),
    ]);
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    return {
      modulos,
      usuario: {
        ...usuario,
        permisos: Object.fromEntries(
          modulos.map((m) => {
            const e = efectivos.find((x) => x.clave === m.clave);
            return [m.clave, { acceso: e?.acceso ?? false, origen: e?.origen ?? 'rol' }];
          }),
        ),
      },
    };
  }

  private async moduloPorClave(clave: string): Promise<ModuloBasico> {
    const modulo = await this.repo.moduloActivoPorClave(clave);
    if (!modulo) throw new NotFoundException(`El módulo "${clave}" no existe`);
    return modulo;
  }

  async fijarPermisoRol(rolId: number, clave: string, acceso: boolean, actorId: number, ip?: string) {
    const rol = await this.repo.rolPorId(rolId);
    if (!rol) throw new NotFoundException('Rol no encontrado');
    if (rol.nombre === 'Administrador') {
      throw new BadRequestException('El rol Administrador siempre tiene acceso a todos los módulos');
    }
    if (clave === 'superadmin') throw new BadRequestException('El panel Superadmin es solo para Administrador');
    const modulo = await this.moduloPorClave(clave);
    const antes = await this.repo.accesoDeRol(rolId, modulo.id);
    await this.repo.guardarAccesoDeRol(rolId, modulo.id, acceso);
    await this.auditoria.registrar(this.db, {
      usuario_id: actorId,
      accion: 'PERMISO_ROL',
      tabla_afectada: 'rol_modulo',
      registro_id: rolId,
      datos_anteriores: { rol: rol.nombre, modulo: clave, acceso: antes ?? false },
      datos_nuevos: { rol: rol.nombre, modulo: clave, acceso },
      ip_usuario: ip,
    });
    return { rol_id: rolId, clave, acceso };
  }

  async fijarPermisoUsuario(usuarioId: number, clave: string, acceso: boolean | null, actorId: number, ip?: string) {
    const usuario = await this.repo.usuarioConNombreDeRol(usuarioId);
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    if (usuario.rol === 'Administrador') {
      throw new BadRequestException('Un Administrador siempre tiene acceso a todos los módulos');
    }
    const modulo = await this.moduloPorClave(clave);
    if (acceso === null) await this.repo.quitarAccesoDeUsuario(usuarioId, modulo.id);
    else await this.repo.guardarAccesoDeUsuario(usuarioId, modulo.id, acceso, actorId);
    await this.auditoria.registrar(this.db, {
      usuario_id: actorId,
      accion: 'PERMISO_USUARIO',
      tabla_afectada: 'usuario_modulo',
      registro_id: usuarioId,
      datos_nuevos: { usuario: usuario.email, modulo: clave, acceso: acceso === null ? 'hereda del rol' : acceso },
      ip_usuario: ip,
    });
    return { usuario_id: usuarioId, clave, acceso };
  }

  async crearRol(
    nombre: string,
    descripcion: string | undefined,
    copiarDe: number | undefined,
    actorId: number,
    ip?: string,
  ) {
    nombre = (nombre || '').trim();
    if (nombre.length < 2) throw new BadRequestException('El nombre del rol es requerido');
    if (await this.repo.existeRolConNombre(nombre)) throw new BadRequestException('Ya existe un rol con ese nombre');
    const rol = await this.repo.insertarRol(nombre, descripcion?.trim() || null);
    if (copiarDe) await this.repo.copiarPermisosDeRol(copiarDe, rol.id);
    await this.auditoria.registrar(this.db, {
      usuario_id: actorId,
      accion: 'CREAR',
      tabla_afectada: 'roles',
      registro_id: rol.id,
      datos_nuevos: rol,
      ip_usuario: ip,
    });
    return rol;
  }

  async eliminarRol(rolId: number, actorId: number, ip?: string) {
    const rol = await this.repo.rolPorId(rolId);
    if (!rol) throw new NotFoundException('Rol no encontrado');
    if (rol.es_sistema) throw new BadRequestException('Los roles del sistema no se pueden eliminar');
    const usados = await this.repo.contarUsuariosDeRol(rolId);
    if (usados > 0)
      throw new BadRequestException(`El rol tiene ${usados} usuario(s) asignado(s). Cámbialos de rol primero`);
    await this.repo.eliminarRol(rolId);
    await this.auditoria.registrar(this.db, {
      usuario_id: actorId,
      accion: 'ELIMINAR',
      tabla_afectada: 'roles',
      registro_id: rolId,
      datos_anteriores: rol,
      ip_usuario: ip,
    });
    return { message: 'Rol eliminado' };
  }
}
