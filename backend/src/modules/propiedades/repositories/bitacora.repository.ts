import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { TABLAS_PROPIEDADES } from '../domain/rastro';

export interface FiltrosBitacora {
  desde?: string;
  hasta?: string;
  propiedadId?: number | null;
  usuarioId?: number | null;
  limite?: number;
}

export interface RegistroBitacora {
  id: number;
  fecha: string;
  usuarioId: number;
  usuario: string;
  rol: string;
  accion: string;
  tabla: string;
  registroId: number;
  propiedadId: number | null;
  propiedad: string;
  detalle: string;
  antes: unknown;
  despues: unknown;
  ip: string;
}

@Injectable()
export class BitacoraRepository {
  constructor(private readonly db: DatabaseService) {}

  async registros(lugarIds: number[], veTodas: boolean, f: FiltrosBitacora): Promise<RegistroBitacora[]> {
    const local = `((ba.fecha AT TIME ZONE current_setting('TIMEZONE')) AT TIME ZONE 'America/La_Paz')`;
    const p: unknown[] = [TABLAS_PROPIEDADES, lugarIds, veTodas];
    let sql = `
      SELECT ba.id::int AS id,
             to_char((ba.fecha AT TIME ZONE current_setting('TIMEZONE')) AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS fecha,
             ba.usuario_id::int AS "usuarioId", COALESCE(u.nombre, 'Usuario eliminado') AS usuario, COALESCE(r.nombre, '') AS rol,
             ba.accion, ba.tabla_afectada AS tabla, ba.registro_id::int AS "registroId",
             ba.lugar_id::int AS "propiedadId", COALESCE(l.nombre, '') AS propiedad,
             COALESCE(ba.detalle, ba.accion || ' ' || ba.tabla_afectada) AS detalle,
             ba.datos_anteriores AS antes, ba.datos_nuevos AS despues, COALESCE(ba.ip_usuario, '') AS ip
        FROM bitacora_auditoria ba
        LEFT JOIN usuario u ON u.id = ba.usuario_id
        LEFT JOIN roles r ON r.id = u.rol_id
        LEFT JOIN lugar l ON l.id = ba.lugar_id
       WHERE ba.tabla_afectada = ANY($1)
         AND (ba.lugar_id = ANY($2) OR (ba.lugar_id IS NULL AND $3::boolean))`;
    if (f.desde) {
      p.push(f.desde);
      sql += ` AND ${local} >= $${p.length}::date`;
    }
    if (f.hasta) {
      p.push(f.hasta);
      sql += ` AND ${local} < ($${p.length}::date + 1)`;
    }
    if (f.propiedadId) {
      p.push(f.propiedadId);
      sql += ` AND ba.lugar_id = $${p.length}`;
    }
    if (f.usuarioId) {
      p.push(f.usuarioId);
      sql += ` AND ba.usuario_id = $${p.length}`;
    }
    p.push(Math.min(Math.max(f.limite ?? 1000, 1), 3000));
    sql += ` ORDER BY ba.id DESC LIMIT $${p.length}`;
    return (await this.db.query(sql, p)).rows;
  }
}
