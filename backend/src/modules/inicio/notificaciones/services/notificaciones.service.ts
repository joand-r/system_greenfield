import { Injectable, Logger } from '@nestjs/common';
import * as webpush from 'web-push';
import { NotificacionRepository, SuscripcionPush } from '../repositories/notificacion.repository';

export interface AvisoPush {
  tipo: string;
  titulo: string;
  mensaje: string;
  /** Pantalla que se abre al tocar el aviso */
  ruta?: string | null;
}

@Injectable()
export class NotificacionesService {
  private readonly logger = new Logger(NotificacionesService.name);
  private readonly configurado: boolean;

  constructor(private readonly repo: NotificacionRepository) {
    const pub = process.env.VAPID_PUBLIC_KEY;
    const priv = process.env.VAPID_PRIVATE_KEY;
    this.configurado = !!(pub && priv);
    if (this.configurado) {
      webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@greenfield.local', pub!, priv!);
    } else {
      this.logger.warn('Avisos push desactivados: faltan VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY en el .env (npm run push:claves)');
    }
  }

  clavePublica() {
    return { activo: this.configurado, clave: this.configurado ? process.env.VAPID_PUBLIC_KEY : null };
  }

  async suscribir(usuarioId: number, s: SuscripcionPush, dispositivo?: string) {
    await this.repo.guardar(usuarioId, s, dispositivo);
    return { ok: true };
  }

  async quitar(usuarioId: number, endpoint: string) {
    await this.repo.quitar(usuarioId, endpoint);
    return { ok: true };
  }

  /** Avisa a todos los dispositivos de un usuario. Nunca rompe la operación que lo origina: si falla, solo queda en el log. */
  async notificar(usuarioId: number | null | undefined, n: AvisoPush) {
    if (!usuarioId || !this.configurado) return;
    try {
      const dispositivos = await this.repo.deUsuario(Number(usuarioId));
      const carga = JSON.stringify({ titulo: n.titulo, mensaje: n.mensaje, ruta: n.ruta || '/', tipo: n.tipo });
      await Promise.all(
        dispositivos.map(async (d) => {
          try {
            await webpush.sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, carga, { TTL: 60 * 60 * 24 });
          } catch (e: any) {
            // 404/410: el dispositivo ya no existe (desinstaló o revocó el permiso) → se elimina
            if (e?.statusCode === 404 || e?.statusCode === 410) await this.repo.borrarVencida(d.endpoint);
            else this.logger.warn(`Push no enviado (${e?.statusCode ?? e?.message})`);
          }
        }),
      );
    } catch (e: any) {
      this.logger.warn(`No se pudo enviar el aviso (${n.tipo}): ${e.message}`);
    }
  }

  /** Avisa a quien está vinculado a una persona de Personal (si tiene usuario) */
  async notificarPersonal(personalId: number | null | undefined, n: AvisoPush) {
    if (!personalId) return;
    try {
      await this.notificar(await this.repo.usuarioDePersonal(Number(personalId)), n);
    } catch (e: any) {
      this.logger.warn(`No se pudo avisar a la persona ${personalId}: ${e.message}`);
    }
  }
}
