import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { PoolClient } from 'pg';

export interface DatosAuditoria {
  usuario_id?: number | null;
  usuarioId?: number | null;
  accion?: string;
  tabla_afectada?: string;
  tabla?: string;
  registro_id?: number | null;
  registroId?: number | null;
  datos_anteriores?: any;
  valores_anteriores?: any;
  datos_nuevos?: any;
  valores_nuevos?: any;
  ip_usuario?: string | null;
  ip?: string | null;
}

@Injectable()
export class AuditoriaService {
  private readonly logger = new Logger(AuditoriaService.name);

  constructor(private readonly db: DatabaseService) {}

  async registrar(clientOrDb: PoolClient | DatabaseService | any, datos: DatosAuditoria): Promise<void> {
    const usuario_id = datos.usuario_id || datos.usuarioId || null;
    const accion = datos.accion || 'ACCION';
    const tabla_afectada = datos.tabla_afectada || datos.tabla || 'general';
    const registro_id = datos.registro_id || datos.registroId || null;
    const datos_anteriores = datos.datos_anteriores || datos.valores_anteriores || null;
    const datos_nuevos = datos.datos_nuevos || datos.valores_nuevos || null;
    const ip_usuario = datos.ip_usuario || datos.ip || null;

    try {
      const query = `
        INSERT INTO bitacora_auditoria 
        (usuario_id, accion, tabla_afectada, registro_id, datos_anteriores, datos_nuevos, ip_usuario) 
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `;
      const params = [
        usuario_id,
        accion,
        tabla_afectada,
        registro_id,
        datos_anteriores ? JSON.stringify(datos_anteriores) : null,
        datos_nuevos ? JSON.stringify(datos_nuevos) : null,
        ip_usuario,
      ];

      if (clientOrDb && typeof clientOrDb.query === 'function') {
        await clientOrDb.query(query, params);
      } else {
        await this.db.query(query, params);
      }
    } catch (error) {
      this.logger.error('Error al registrar auditoría:', error);
      // No relanzar para no romper la transacción principal
    }
  }

  async obtenerHistorial(tabla: string, registroId: number) {
    try {
      const result = await this.db.query(
        `SELECT ba.*, u.nombre as usuario_nombre, COALESCE(u.email, u.usuario) as usuario_email
         FROM bitacora_auditoria ba
         LEFT JOIN usuario u ON ba.usuario_id = u.id
         WHERE ba.tabla_afectada = $1 AND ba.registro_id = $2
         ORDER BY ba.fecha DESC`,
        [tabla, registroId]
      );
      return result.rows;
    } catch (error) {
      this.logger.error('Error al obtener historial de auditoría:', error);
      throw error;
    }
  }
}
