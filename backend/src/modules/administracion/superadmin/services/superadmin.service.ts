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

  /** Una ficha de Personal solo se vincula a un usuario */
  private async revisarPersonal(personalId: number | null | undefined, usuarioId?: number) {
    if (!personalId) return null;
    const otro = await this.superadminRepository.usuarioDePersonal(Number(personalId));
    if (otro && Number(otro.id) !== Number(usuarioId)) {
      throw new BadRequestException(`Esa persona ya está vinculada al usuario ${otro.email || otro.usuario}`);
    }
    return Number(personalId);
  }

  /** Acceso del usuario: correo (administrativos) o usuario + PIN (comerciales). Debe tener al menos uno. */
  private normalizarAcceso(data: { email?: string | null; usuario?: string | null; password?: string }, exigirClave: boolean) {
    const email = data.email?.trim().toLowerCase() || null;
    const usuario = data.usuario?.trim().toLowerCase() || null;
    if (!email && !usuario) throw new BadRequestException('Indica un correo o un usuario para entrar');
    if (usuario && !/^[a-z0-9._-]{3,40}$/.test(usuario)) {
      throw new BadRequestException('El usuario debe tener de 3 a 40 caracteres: letras, números, punto, guion o guion bajo');
    }
    const clave = data.password?.trim() || '';
    if (exigirClave && !clave) throw new BadRequestException(email ? 'La contraseña es obligatoria' : 'El PIN es obligatorio');
    if (clave) {
      if (!email && !/^\d{4,6}$/.test(clave)) throw new BadRequestException('El PIN debe tener de 4 a 6 dígitos');
      if (email && clave.length < 6) throw new BadRequestException('La contraseña debe tener al menos 6 caracteres');
    }
    return { email, usuario };
  }

  async crearUsuario(data: { nombre: string; email?: string | null; usuario?: string | null; password: string; rol_id: number; personal_id?: number | null }, usuarioId?: number, ip?: string) {
    if (!data.nombre || !data.rol_id) {
      throw new BadRequestException('Nombre y rol son requeridos');
    }
    const { email, usuario } = this.normalizarAcceso(data, true);

    if (email && (await this.superadminRepository.checkEmailExists(email))) {
      throw new BadRequestException('El email ya está registrado');
    }
    if (usuario && (await this.superadminRepository.checkUsuarioExists(usuario))) {
      throw new BadRequestException('Ese usuario ya está en uso');
    }

    const personalId = await this.revisarPersonal(data.personal_id);
    return this.superadminRepository.crearUsuario({ ...data, email, usuario, personal_id: personalId });
  }

  async actualizarUsuario(id: number, data: { nombre: string; email?: string | null; usuario?: string | null; password?: string; rol_id: number; personal_id?: number | null }, usuarioId?: number, ip?: string) {
    if (!data.nombre || !data.rol_id) {
      throw new BadRequestException('Nombre y rol son requeridos');
    }
    const { email, usuario } = this.normalizarAcceso(data, false);

    if (email && (await this.superadminRepository.checkEmailExists(email, id))) {
      throw new BadRequestException('El email ya está registrado por otro usuario');
    }
    if (usuario && (await this.superadminRepository.checkUsuarioExists(usuario, id))) {
      throw new BadRequestException('Ese usuario ya está en uso por otro usuario');
    }

    const personalId = await this.revisarPersonal(data.personal_id, id);
    const updated = await this.superadminRepository.actualizarUsuario(id, { ...data, email, usuario, personal_id: personalId });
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
