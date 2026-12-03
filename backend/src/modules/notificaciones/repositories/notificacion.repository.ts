import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';

export interface SuscripcionPush {
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** Dispositivos que aceptaron recibir avisos push */
@Injectable()
export class NotificacionRepository {
  constructor(private readonly db: DatabaseService) {}

  /**
   * Guarda el dispositivo para este usuario. Si ese dispositivo ya estaba registrado (aunque fuera de otro usuario),
   * pasa a ser de quien acaba de entrar: los avisos del usuario anterior dejan de llegarle.
   */
  async guardar(usuarioId: number, s: SuscripcionPush, dispositivo?: string) {
    await this.db.query(
      `INSERT INTO push_suscripcion (usuario_id, endpoint, p256dh, auth, dispositivo)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (endpoint) DO UPDATE
         SET usuario_id = EXCLUDED.usuario_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth,
             dispositivo = EXCLUDED.dispositivo, updated_at = NOW()`,
      [usuarioId, s.endpoint, s.p256dh, s.auth, dispositivo?.slice(0, 200) ?? null],
    );
  }

  /** Quita el dispositivo, pero solo si sigue siendo de ese usuario (no borra el de quien entró después) */
  async quitar(usuarioId: number, endpoint: string) {
    await this.db.query('DELETE FROM push_suscripcion WHERE endpoint = $1 AND usuario_id = $2', [endpoint, usuarioId]);
  }

  /** Quita un dispositivo que ya no recibe avisos (el servicio de push respondió que dejó de existir) */
  async borrarVencida(endpoint: string) {
    await this.db.query('DELETE FROM push_suscripcion WHERE endpoint = $1', [endpoint]);
  }

  async deUsuario(usuarioId: number): Promise<SuscripcionPush[]> {
    const r = await this.db.query('SELECT endpoint, p256dh, auth FROM push_suscripcion WHERE usuario_id = $1', [usuarioId]);
    return r.rows;
  }

  /** Usuario vinculado a una persona de Personal (para avisar a quien tenía la camioneta) */
  async usuarioDePersonal(personalId: number): Promise<number | null> {
    const r = await this.db.query('SELECT id FROM usuario WHERE personal_id = $1', [personalId]);
    return r.rows[0] ? Number(r.rows[0].id) : null;
  }
}
