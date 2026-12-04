import { Injectable, NotFoundException } from '@nestjs/common';
import { randomInt } from 'crypto';
import * as bcrypt from 'bcryptjs';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';
import { UsuariosComercialesRepository } from '../repositories/usuarios-comerciales.repository';

/** Único rol sobre el que se puede actuar */
export const ROL_COMERCIAL = 'Comercial';

const ALFABETO = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin 0/O, 1/l/I

/** PIN de 6 dígitos (comerciales sin correo) o contraseña temporal de 10 caracteres (con correo) */
export const generarClave = (conCorreo: boolean): string => {
  if (conCorreo) return Array.from({ length: 10 }, () => ALFABETO[randomInt(ALFABETO.length)]).join('');
  let pin: string;
  do {
    pin = String(randomInt(0, 1_000_000)).padStart(6, '0');
  } while (/^(\d)\1+$/.test(pin)); // evita 000000, 111111…
  return pin;
};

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

  /**
   * Genera una clave nueva y la devuelve UNA sola vez. En el sistema solo queda su versión cifrada
   * (no se puede volver a ver). Se registra en la bitácora, sin guardar la clave.
   */
  async restablecerClave(id: number, actorId: number, ip?: string) {
    const u = await this.comercial(id);
    const conCorreo = !!u.email;
    const clave = generarClave(conCorreo);
    await this.repo.fijarClave(id, await bcrypt.hash(clave, 10));
    await this.auditoria.registrar(this.db, {
      usuario_id: actorId,
      accion: 'RESTABLECER_CLAVE',
      tabla_afectada: 'usuario',
      registro_id: id,
      datos_nuevos: { usuario: u.usuario || u.email, tipo: conCorreo ? 'contraseña' : 'PIN' },
      ip_usuario: ip,
    });
    return { id, nombre: u.nombre, usuario: u.usuario, email: u.email, tipo: conCorreo ? 'CONTRASEÑA' : 'PIN', clave };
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
