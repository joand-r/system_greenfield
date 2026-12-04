import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';

/** Solo trabaja con usuarios del rol indicado (Comercial): nunca ve ni toca administradores ni otros roles. */
@Injectable()
export class UsuariosComercialesRepository {
  constructor(private readonly db: DatabaseService) {}

  async listar(rol: string) {
    const r = await this.db.query(
      `SELECT u.id, u.nombre, u.usuario, u.email, u.created_at,
              (u.bloqueado_hasta IS NOT NULL AND u.bloqueado_hasta > NOW()) AS bloqueado,
              CASE WHEN u.bloqueado_hasta > NOW() THEN u.bloqueado_hasta END AS bloqueado_hasta,
              u.intentos_fallidos,
              pe.nombre AS personal_nombre, pe.cargo, pe.departamento,
              ve.placa AS vehiculo_placa
         FROM usuario u
         JOIN roles r ON r.id = u.rol_id AND r.nombre = $1
         LEFT JOIN v_personal pe ON pe.id = u.personal_id
         LEFT JOIN LATERAL (
           SELECT v.placa FROM v_vehiculos_control v WHERE v.comercial_actual_id = u.id ORDER BY v.placa LIMIT 1
         ) ve ON true
        ORDER BY u.nombre`,
      [rol],
    );
    return r.rows;
  }

  async obtener(id: number, rol: string) {
    const r = await this.db.query(
      `SELECT u.id, u.nombre, u.usuario, u.email
         FROM usuario u JOIN roles r ON r.id = u.rol_id
        WHERE u.id = $1 AND r.nombre = $2`,
      [id, rol],
    );
    return r.rows[0] || null;
  }

  /** Guarda la clave temporal (ya cifrada), la marca para cambio obligatorio y deja el acceso desbloqueado */
  async fijarClave(id: number, hash: string) {
    await this.db.query(
      'UPDATE usuario SET password = $2, debe_cambiar_clave = TRUE, intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = $1',
      [id, hash],
    );
  }

  async desbloquear(id: number) {
    await this.db.query('UPDATE usuario SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = $1', [id]);
  }
}
