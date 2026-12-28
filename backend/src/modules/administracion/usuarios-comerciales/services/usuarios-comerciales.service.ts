import { Injectable, NotFoundException } from '@nestjs/common';
import { randomInt } from 'crypto';
import * as bcrypt from 'bcryptjs';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';
import { UsuariosComercialesRepository } from '../repositories/usuarios-comerciales.repository';

export const ROL_COMERCIAL = 'Comercial';

const ALFABETO = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const generarClave = (): string =>
  Array.from({ length: 10 }, () => ALFABETO[randomInt(ALFABETO.length)]).join('');

@Injectable()
export class UsuariosComercialesService {
  constructor(
    private readonly repo: UsuariosComercialesRepository,
    private readonly db: DatabaseService,
    private readonly auditoria: AuditoriaService,
  ) {}

  listar() {
    return this.repo.listar(ROL_COMERCIAL);
  }

  private async comercial(id: number) {
    const u = await this.repo.obtener(id, ROL_COMERCIAL);
    if (!u) throw new NotFoundException('Usuario comercial no encontrado');
    return u;
  }

  async restablecerClave(id: number, actorId: number, ip?: string) {
    const u = await this.comercial(id);
    const clave = generarClave();
    await this.repo.fijarClave(id, await bcrypt.hash(clave, 10));
    await this.auditoria.registrar(this.db, {
      usuario_id: actorId,
      accion: 'RESTABLECER_CLAVE',
      tabla_afectada: 'usuario',
      registro_id: id,
      datos_nuevos: { usuario: u.usuario || u.email, tipo: 'contraseña' },
      ip_usuario: ip,
    });
    return { id, nombre: u.nombre, usuario: u.usuario, email: u.email, tipo: 'CONTRASEÑA', clave };
  }

  async desbloquear(id: number, actorId: number, ip?: string) {
    const u = await this.comercial(id);
    await this.repo.desbloquear(id);
    await this.auditoria.registrar(this.db, {
      usuario_id: actorId,
      accion: 'DESBLOQUEAR_USUARIO',
      tabla_afectada: 'usuario',
      registro_id: id,
      datos_nuevos: { usuario: u.usuario || u.email },
      ip_usuario: ip,
    });
    return { id, mensaje: 'Acceso desbloqueado' };
  }
}
