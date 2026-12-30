import type { CrearSolicitudDto } from '../dto/solicitud.dto';
import { Injectable } from '@nestjs/common';
import { PoolClient } from 'pg';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';

const SELECT_SOLICITUD = `
  SELECT s.id, s.codigo, s.estado, s.activo_id, mo.placa, a.nombre AS vehiculo, mo.modelo, mo.tipo_vehiculo,
         s.comercial_id, COALESCE(s.colaborador_nombre, pe.nombre) AS comercial, s.origen, s.creada_por, cr.nombre AS creada_por_nombre, s.kilometraje, s.es_rutinario, s.es_reparacion, s.es_menor,
         s.taller_id, t.nombre AS taller, t.direccion AS taller_direccion, s.observaciones,
         s.fecha_agenda::TEXT AS fecha_agenda,
         TO_CHAR(s.hora_agenda_inicio, 'HH24:MI') AS hora_agenda_inicio,
         TO_CHAR(s.hora_agenda_fin, 'HH24:MI')    AS hora_agenda_fin,
         s.firmada_at, s.firmado_url, s.reservada_at, s.motivo_rechazo, s.actividad_id, s.created_at, s.creada_offline_en,
         s.estado::TEXT AS estado_texto
    FROM solicitud_mantenimiento s
    JOIN activo a        ON a.id = s.activo_id
    JOIN motorizados mo  ON mo.activo_id = s.activo_id
    JOIN usuario pe      ON pe.id = s.comercial_id
    LEFT JOIN usuario cr ON cr.id = s.creada_por
    LEFT JOIN taller t   ON t.id = s.taller_id
`;

@Injectable()
export class SolicitudRepository {
  constructor(
    private readonly db: DatabaseService,
    private readonly auditoria: AuditoriaService,
  ) {}

  private async transaccion<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      const out = await fn(client);
      await client.query('COMMIT');
      return out;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }

  private async auditar(c: PoolClient, id: number, accion: string, datos: unknown, usuarioId?: number, ip?: string) {
    await this.auditoria.registrar(c, {
      usuario_id: usuarioId,
      accion,
      tabla_afectada: 'solicitud_mantenimiento',
      registro_id: id,
      datos_nuevos: datos,
      ip_usuario: ip,
    });
  }

  async vehiculosDelComercial(comercialId: number) {
    const r = await this.db.query(
      `SELECT v.*,
              CASE WHEN v.comercial_actual_id = $1 THEN 'ASIGNADA' ELSE 'PRESTAMO' END AS acceso,
              pr.desde AS prestamo_desde
         FROM v_vehiculos_control v
         LEFT JOIN LATERAL (
              SELECT p.fecha_inicio::text AS desde
                FROM actividad_vehicular av
                JOIN actividad_prestamo p ON p.actividad_id = av.id
               WHERE av.activo_id = v.id AND av.estado = 'EN_CURSO' AND p.fecha_fin IS NULL
                 AND av.personal_id = (SELECT u.personal_id FROM usuario u WHERE u.id = $1)
               ORDER BY p.fecha_inicio DESC LIMIT 1) pr ON TRUE
        WHERE v.comercial_actual_id = $1 OR pr.desde IS NOT NULL
        ORDER BY COALESCE(v.comercial_actual_id = $1, FALSE) DESC, v.placa`,
      [comercialId],
    );
    return r.rows;
  }

  async vehiculo(activoId: number) {
    const r = await this.db.query('SELECT * FROM v_vehiculos_control WHERE id = $1', [activoId]);
    return r.rows[0] || null;
  }

  async detalles(solicitudId: number) {
    const r = await this.db.query(
      `SELECT d.id, d.tipo_mantenimiento_id, tm.nombre, d.nota
         FROM solicitud_mantenimiento_detalle d JOIN tipo_mantenimiento tm ON tm.id = d.tipo_mantenimiento_id
        WHERE d.solicitud_id = $1 ORDER BY d.id`,
      [solicitudId],
    );
    return r.rows;
  }

  async ultimoMantenimiento(activoId: number) {
    const r = await this.db.query(
      `SELECT COALESCE(STRING_AGG(tm.nombre, ', ' ORDER BY tm.nombre), 'Mantenimiento') AS servicio,
              COALESCE(ARRAY_AGG(tm.id) FILTER (WHERE tm.id IS NOT NULL), '{}') AS tipos_ids,
              av.kilometraje, tl.nombre AS proveedor, m.fecha_inicio::TEXT AS fecha
         FROM actividad_vehicular av
         JOIN actividad_mantenimiento m ON m.actividad_id = av.id
         LEFT JOIN taller tl ON tl.id = m.taller_id
         LEFT JOIN mantenimiento_detalle md ON md.mantenimiento_id = av.id
         LEFT JOIN tipo_mantenimiento tm ON tm.id = md.tipo_mantenimiento_id
        WHERE av.activo_id = $1 AND av.estado <> 'ANULADA'
        GROUP BY av.id, av.kilometraje, tl.nombre, m.fecha_inicio
        ORDER BY m.fecha_inicio DESC, av.id DESC LIMIT 1`,
      [activoId],
    );
    return r.rows[0] || null;
  }

  async obtener(id: number) {
    const s = (await this.db.query(`${SELECT_SOLICITUD} WHERE s.id = $1`, [id])).rows[0];
    if (!s) return null;
    const [detalles, ultima] = await Promise.all([this.detalles(id), this.ultimoMantenimiento(s.activo_id)]);
    return { ...s, detalles, ultima };
  }

  async listar(f: { estado?: string; activo_id?: number; comercial_id?: number }) {
    const r = await this.db.query(
      `${SELECT_SOLICITUD}
        WHERE ($1::TEXT IS NULL OR s.estado::TEXT = $1)
          AND ($2::BIGINT IS NULL OR s.activo_id = $2)
          AND ($3::INT IS NULL OR s.comercial_id = $3)
        ORDER BY s.created_at DESC LIMIT 200`,
      [f.estado ?? null, f.activo_id ?? null, f.comercial_id ?? null],
    );
    return r.rows;
  }

  crear(
    d: CrearSolicitudDto,
    comercialId: number,
    activoId: number,
    ip?: string,
    extra?: {
      origen: 'COMERCIAL' | 'ENCARGADO';
      creada_por: number;
      colaborador_nombre?: string | null;
      clave_cliente?: string | null;
    },
  ) {
    return this.transaccion(async (c) => {
      const r = await c.query(
        `INSERT INTO solicitud_mantenimiento
           (activo_id, comercial_id, kilometraje, es_rutinario, es_reparacion, es_menor, taller_id, observaciones, origen, creada_por, colaborador_nombre, clave_cliente, creada_offline_en, estado, reservada_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
                 CASE WHEN $6::boolean THEN 'RESERVADA'::estadosolicitudmantenimiento ELSE 'PENDIENTE'::estadosolicitudmantenimiento END,
                 CASE WHEN $6::boolean THEN CURRENT_TIMESTAMP ELSE NULL END)
         RETURNING id`,
        [
          activoId,
          comercialId,
          d.kilometraje,
          d.es_rutinario,
          d.es_reparacion,
          !!d.es_menor,
          d.taller_id,
          d.observaciones?.trim() || null,
          extra?.origen ?? 'COMERCIAL',
          extra?.creada_por ?? comercialId,
          extra?.colaborador_nombre ?? null,
          extra?.clave_cliente ?? null,
          d.creada_offline_en ?? null,
        ],
      );
      const id: number = r.rows[0].id;
      for (const t of d.detalles) {
        await c.query(
          'INSERT INTO solicitud_mantenimiento_detalle (solicitud_id, tipo_mantenimiento_id, nota) VALUES ($1, $2, $3)',
          [id, t.tipo_mantenimiento_id, t.nota?.trim() || null],
        );
      }
      await this.auditar(
        c,
        id,
        'INSERT',
        { activo_id: activoId, comercial_id: comercialId, origen: extra?.origen ?? 'COMERCIAL', ...d },
        extra?.creada_por ?? comercialId,
        ip,
      );
      return id;
    });
  }

  async idPorClaveCliente(clave: string, comercialId: number): Promise<number | null> {
    const r = await this.db.query(
      'SELECT id FROM solicitud_mantenimiento WHERE clave_cliente = $1 AND comercial_id = $2',
      [clave, comercialId],
    );
    return r.rows[0] ? Number(r.rows[0].id) : null;
  }

  async contarPorAtender(): Promise<number> {
    const r = await this.db.query(
      `SELECT COUNT(*)::INT AS n FROM solicitud_mantenimiento WHERE estado::TEXT IN ('PENDIENTE', 'FIRMADA') OR (es_menor AND estado::TEXT = 'RESERVADA')`,
    );
    return r.rows[0].n;
  }

  cambiarEstado(id: number, desde: string[], campos: Record<string, unknown>, usuarioId?: number, ip?: string) {
    return this.transaccion(async (c) => {
      const claves = Object.keys(campos);
      const sets = claves.map((k, i) => `${k} = $${i + 3}`).join(', ');
      const r = await c.query(
        `UPDATE solicitud_mantenimiento SET ${sets} WHERE id = $1 AND estado::TEXT = ANY($2::TEXT[]) RETURNING id`,
        [id, desde, ...claves.map((k) => campos[k])],
      );
      if (!r.rowCount) return false;
      await this.auditar(c, id, 'UPDATE', campos, usuarioId, ip);
      return true;
    });
  }
}
