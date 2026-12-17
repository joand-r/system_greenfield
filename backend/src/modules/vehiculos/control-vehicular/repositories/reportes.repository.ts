import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';

/** Cada fila es una camioneta en trámite (solicitud) o en el taller (mantenimiento abierto) */
const FILAS_DETALLE = `
  SELECT * FROM (
    SELECT 'SOLICITUD'::TEXT AS origen, s.id AS solicitud_id, NULL::BIGINT AS actividad_id, s.activo_id, mo.placa, us.nombre AS comercial,
           CASE s.estado WHEN 'PENDIENTE' THEN 'Solicitada' WHEN 'FIRMADA' THEN 'Pendiente de aprobación' WHEN 'RESERVADA' THEN CASE WHEN s.es_menor THEN 'Servicio menor, aún no ingresa' ELSE 'Aprobada, aún no ingresa' END ELSE 'Aprobada, aún no ingresa' END AS estado,
           s.estado::TEXT AS estado_clave,
           COALESCE((SELECT json_agg(tm.nombre || COALESCE(': ' || d.nota, '') ORDER BY d.id)
                       FROM solicitud_mantenimiento_detalle d JOIN tipo_mantenimiento tm ON tm.id = d.tipo_mantenimiento_id
                      WHERE d.solicitud_id = s.id), '[]'::json) AS trabajos,
           s.es_rutinario, s.es_reparacion, s.observaciones AS nota_comercial,
           t.nombre AS taller,
           s.fecha_agenda::TEXT AS fecha_ingreso, TO_CHAR(s.hora_agenda_inicio, 'HH24:MI') AS hora_ingreso,
           g.id AS seguimiento_id, g.fecha_entrega_estimada::TEXT AS fecha_entrega, g.observaciones, g.se_quedo_en, g.se_quedo_en_at,
           s.created_at AS ordenar
      FROM solicitud_mantenimiento s
      JOIN motorizados mo ON mo.activo_id = s.activo_id
      JOIN usuario us     ON us.id = s.comercial_id
      LEFT JOIN taller t  ON t.id = s.taller_id
      LEFT JOIN seguimiento_mantenimiento g ON g.solicitud_id = s.id
     WHERE s.estado IN ('PENDIENTE', 'FIRMADA', 'RESERVADA')

    UNION ALL

    SELECT 'MANTENIMIENTO'::TEXT, sol.id, m.actividad_id, av.activo_id, mo.placa, pc.nombre,
           'En taller', 'EN_TALLER',
           COALESCE((SELECT json_agg(tm.nombre || COALESCE(': ' || d.nota, '') ORDER BY d.id)
                       FROM mantenimiento_detalle d JOIN tipo_mantenimiento tm ON tm.id = d.tipo_mantenimiento_id
                      WHERE d.mantenimiento_id = m.actividad_id), '[]'::json),
           COALESCE(sol.es_rutinario, FALSE), COALESCE(sol.es_reparacion, FALSE), sol.observaciones,
           tl.nombre,
           m.fecha_inicio::TEXT, TO_CHAR(m.hora_inicio, 'HH24:MI'),
           g.id, g.fecha_entrega_estimada::TEXT, COALESCE(g.observaciones, m.observacion), g.se_quedo_en, g.se_quedo_en_at,
           av.created_at
      FROM actividad_mantenimiento m
      JOIN actividad_vehicular av ON av.id = m.actividad_id
      JOIN motorizados mo         ON mo.activo_id = av.activo_id
      LEFT JOIN personal pc       ON pc.id = av.personal_id
      JOIN taller tl              ON tl.id = m.taller_id
      LEFT JOIN solicitud_mantenimiento sol ON sol.actividad_id = m.actividad_id
      LEFT JOIN LATERAL (
        SELECT * FROM seguimiento_mantenimiento x
         WHERE x.actividad_id = m.actividad_id OR x.solicitud_id = sol.id
         ORDER BY (x.actividad_id IS NOT NULL) DESC LIMIT 1
      ) g ON TRUE
     WHERE m.fecha_fin IS NULL AND av.estado::TEXT <> 'ANULADA'
  ) f
  ORDER BY (f.origen = 'MANTENIMIENTO') DESC, f.fecha_ingreso NULLS LAST, f.ordenar
`;

@Injectable()
export class ReportesRepository {
  constructor(private readonly db: DatabaseService) {}

  async detalleCamionetas() {
    return (await this.db.query(FILAS_DETALLE)).rows;
  }

  /** Crea o actualiza lo que completó el operador de una solicitud o de un mantenimiento */
  async guardarSeguimiento(
    destino: { solicitud_id?: number; actividad_id?: number },
    datos: { fecha_entrega_estimada: string | null; observaciones: string | null; se_quedo_en: string | null },
    usuarioId?: number,
  ) {
    const col = destino.actividad_id ? 'actividad_id' : 'solicitud_id';
    const id = destino.actividad_id ?? destino.solicitud_id;
    const previo = (await this.db.query(`SELECT id, se_quedo_en FROM seguimiento_mantenimiento WHERE ${col} = $1`, [id])).rows[0];
    // La fecha de "Se quedó en" se renueva solo cuando el texto cambia
    const cambioTexto = (previo?.se_quedo_en ?? null) !== datos.se_quedo_en;
    if (previo) {
      await this.db.query(
        `UPDATE seguimiento_mantenimiento
            SET fecha_entrega_estimada = $2, observaciones = $3, se_quedo_en = $4,
                se_quedo_en_at = CASE WHEN $5 THEN (CASE WHEN $4::TEXT IS NULL THEN NULL ELSE CURRENT_TIMESTAMP END) ELSE se_quedo_en_at END,
                actualizado_por = $6, updated_at = CURRENT_TIMESTAMP
          WHERE id = $1`,
        [previo.id, datos.fecha_entrega_estimada, datos.observaciones, datos.se_quedo_en, cambioTexto, usuarioId ?? null],
      );
    } else {
      await this.db.query(
        `INSERT INTO seguimiento_mantenimiento (${col}, fecha_entrega_estimada, observaciones, se_quedo_en, se_quedo_en_at, actualizado_por)
         VALUES ($1, $2, $3, $4, CASE WHEN $4::TEXT IS NULL THEN NULL ELSE CURRENT_TIMESTAMP END, $5)`,
        [id, datos.fecha_entrega_estimada, datos.observaciones, datos.se_quedo_en, usuarioId ?? null],
      );
    }
  }
}
