import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { SuperadminRepository } from '../repositories/superadmin.repository';

@Injectable()
export class SuperadminService {
  constructor(private readonly superadminRepository: SuperadminRepository) {}

  async obtenerBitacora(params: any) {
    return this.superadminRepository.getBitacora(params);
  }

  async obtenerBitacoraTablas() {
    return this.superadminRepository.getBitacoraTablas();
  }

  async obtenerBitacoraStats() {
    return this.superadminRepository.getBitacoraStats();
  }

  async obtenerUsuarios() {
    return this.superadminRepository.getUsuarios();
  }

  async obtenerRoles() {
    return this.superadminRepository.getRoles();
  }

  /** Personal que se puede vincular a un usuario (con el usuario que ya lo tiene, si hay) */
  obtenerPersonal() {
    return this.superadminRepository.getPersonal();
  }

  /**
   * Toda cuenta se une a una persona de Personal: de ahí sale el nombre del usuario (no se escribe aparte).
   * Una ficha de Personal solo se vincula a un usuario.
   */
  private async personaElegida(personalId: number | null | undefined, usuarioId?: number) {
    if (!personalId) throw new BadRequestException('Elige a la persona (Personal): de ahí se toma el nombre del usuario');
    const persona = await this.superadminRepository.personalPorId(Number(personalId));
    if (!persona) throw new BadRequestException('La persona elegida no existe');
    const otro = await this.superadminRepository.usuarioDePersonal(Number(personalId));
    if (otro && Number(otro.id) !== Number(usuarioId)) {
      throw new BadRequestException(`Esa persona ya está vinculada al usuario ${otro.email || otro.usuario}`);
    }
    return { id: Number(personalId), nombre: persona.nombre as string };
  }

  /** Acceso del usuario: correo Y usuario son obligatorios; cualquiera de los dos sirve para entrar con la misma contraseña */
  private normalizarAcceso(data: { email?: string | null; usuario?: string | null; password?: string }, exigirClave: boolean) {
    const email = data.email?.trim().toLowerCase() || '';
    const usuario = data.usuario?.trim().toLowerCase() || '';
    if (!email) throw new BadRequestException('Escribe el correo del usuario');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BadRequestException('El correo no es válido');
    if (!usuario) throw new BadRequestException('Escribe el nombre de usuario');
    if (!/^[a-z0-9._-]{3,40}$/.test(usuario)) {
      throw new BadRequestException('El usuario debe tener de 3 a 40 caracteres: letras, números, punto, guion o guion bajo');
    }
    const clave = data.password?.trim() || '';
    if (exigirClave && !clave) throw new BadRequestException('La contraseña es obligatoria');
    if (clave && clave.length < 6) throw new BadRequestException('La contraseña debe tener al menos 6 caracteres');
    return { email, usuario };
  }

  async crearUsuario(data: { email: string; usuario: string; password: string; rol_id: number; personal_id: number }, usuarioId?: number, ip?: string) {
    if (!data.rol_id) throw new BadRequestException('El rol es requerido');
    const { email, usuario } = this.normalizarAcceso(data, true);

    if (await this.superadminRepository.checkEmailExists(email)) {
      throw new BadRequestException('El email ya está registrado');
    }
    if (await this.superadminRepository.checkUsuarioExists(usuario)) {
      throw new BadRequestException('Ese usuario ya está en uso');
    }

    const persona = await this.personaElegida(data.personal_id);
    return this.superadminRepository.crearUsuario({ ...data, nombre: persona.nombre, email, usuario, personal_id: persona.id });
  }

  async actualizarUsuario(id: number, data: { email: string; usuario: string; password?: string; rol_id: number; personal_id: number }, usuarioId?: number, ip?: string) {
    if (!data.rol_id) throw new BadRequestException('El rol es requerido');
    const { email, usuario } = this.normalizarAcceso(data, false);

    if (await this.superadminRepository.checkEmailExists(email, id)) {
      throw new BadRequestException('El email ya está registrado por otro usuario');
    }
    if (await this.superadminRepository.checkUsuarioExists(usuario, id)) {
      throw new BadRequestException('Ese usuario ya está en uso por otro usuario');
    }

    const persona = await this.personaElegida(data.personal_id, id);
    const updated = await this.superadminRepository.actualizarUsuario(id, { ...data, nombre: persona.nombre, email, usuario, personal_id: persona.id });
    if (!updated) {
      throw new NotFoundException('Usuario no encontrado');
    }
    return updated;
  }

  async eliminarUsuario(id: number, currentUserId?: number) {
    if (currentUserId && Number(id) === Number(currentUserId)) {
      throw new BadRequestException('No puedes eliminar tu propio usuario');
    }

    const deleted = await this.superadminRepository.eliminarUsuario(id);
    if (!deleted) {
      throw new NotFoundException('Usuario no encontrado');
    }
    return { message: 'Usuario eliminado exitosamente' };
  }

  async obtenerBackupsInfo() {
    return this.superadminRepository.getBackupsInfo();
  }
}
