import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from './database.service';

export interface Consultable {
  query(text: string, params?: unknown[]): Promise<unknown>;
}

export interface DatosAuditoria {
  usuario_id?: number | null;
  usuarioId?: number | null;
  accion?: string;
  tabla_afectada?: string;
  tabla?: string;
  registro_id?: number | null;
  registroId?: number | null;
  datos_anteriores?: unknown;
  valores_anteriores?: unknown;
  datos_nuevos?: unknown;
  valores_nuevos?: unknown;
  ip_usuario?: string | null;
  ip?: string | null;
  lugar_id?: number | null;
  detalle?: string | null;
}

@Injectable()
export class AuditoriaService {
  private readonly logger = new Logger(AuditoriaService.name);

  constructor(private readonly db: DatabaseService) {}

  async registrar(clientOrDb: Consultable | null, datos: DatosAuditoria): Promise<void> {
    const usuario_id = datos.usuario_id || datos.usuarioId || null;
    const accion = datos.accion || 'ACCION';
    const tabla_afectada = datos.tabla_afectada || datos.tabla || 'general';
    const registro_id = datos.registro_id || datos.registroId || null;
    const datos_anteriores = datos.datos_anteriores || datos.valores_anteriores || null;
    const datos_nuevos = datos.datos_nuevos || datos.valores_nuevos || null;
    const ip_usuario = datos.ip_usuario || datos.ip || null;
    const lugar_id = datos.lugar_id ?? null;
    const detalle = datos.detalle ? String(datos.detalle).slice(0, 240) : null;

    try {
      const query = `
        INSERT INTO bitacora_auditoria 
        (usuario_id, accion, tabla_afectada, registro_id, datos_anteriores, datos_nuevos, ip_usuario, lugar_id, detalle) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `;
      const params = [
        usuario_id,
        accion,
        tabla_afectada,
        registro_id,
        datos_anteriores ? JSON.stringify(datos_anteriores) : null,
        datos_nuevos ? JSON.stringify(datos_nuevos) : null,
        ip_usuario,
        lugar_id,
        detalle,
      ];

      if (clientOrDb && typeof clientOrDb.query === 'function') {
        await clientOrDb.query(query, params);
      } else {
        await this.db.query(query, params);
      }
    } catch (error) {
      this.logger.error('Error al registrar auditoría:', error);
    }
  }
}
