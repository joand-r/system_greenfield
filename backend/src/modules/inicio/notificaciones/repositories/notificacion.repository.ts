import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';

export interface SuscripcionPush {
  endpoint: string;
  p256dh: string;
  auth: string;
}

@Injectable()
export class NotificacionRepository {
  constructor(private readonly db: DatabaseService) {}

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

  async quitar(usuarioId: number, endpoint: string) {
    await this.db.query('DELETE FROM push_suscripcion WHERE endpoint = $1 AND usuario_id = $2', [endpoint, usuarioId]);
  }

  async borrarVencida(endpoint: string) {
    await this.db.query('DELETE FROM push_suscripcion WHERE endpoint = $1', [endpoint]);
  }

  async deUsuario(usuarioId: number): Promise<SuscripcionPush[]> {
    const r = await this.db.query('SELECT endpoint, p256dh, auth FROM push_suscripcion WHERE usuario_id = $1', [
      usuarioId,
    ]);
    return r.rows;
  }

  async usuarioDePersonal(personalId: number): Promise<number | null> {
    const r = await this.db.query('SELECT id FROM usuario WHERE personal_id = $1', [personalId]);
    return r.rows[0] ? Number(r.rows[0].id) : null;
  }
}
