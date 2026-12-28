import { Injectable } from '@nestjs/common';
import type { PoolClient, QueryResult } from 'pg';

@Injectable()
export class SolicitudesRepository {
  insertarEvento(
    c: PoolClient,
    solicitudId: number | null,
    estado: string | null,
    usuarioId: number | null,
    nota: string | null,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO prop_solicitud_mant_evento (solicitud_id, estado, usuario_id, nota) VALUES ($1,$2,$3,$4)`,
      [solicitudId, estado, usuarioId, nota],
    );
  }

  numeroDeSolicitudAbiertaDeTarea(c: PoolClient, tareaId: number | null): Promise<QueryResult> {
    return c.query(
      `SELECT s.numero FROM prop_solicitud_mant_tarea st JOIN prop_solicitud_mant s ON s.id = st.solicitud_id
            WHERE st.tarea_id = $1 AND s.estado IN ('enviada', 'observada', 'aprobada') LIMIT 1`,
      [tareaId],
    );
  }

  tallerExiste(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT 1 FROM taller WHERE id = $1`, [id]);
  }

  insertarSolicitud(
    c: PoolClient,
    equipoId: number | null,
    lugarId: number | null,
    solicitanteId: number | null,
    fecha: string | null,
    tipo: 'correctivo' | 'preventivo',
    urgencia: 'urgente' | 'normal',
    lectura: number | null,
    descripcion: string | null,
    tallerId: number | null,
    montoEstimado: number | null,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO prop_solicitud_mant (equipo_id, lugar_id, solicitante_id, fecha, tipo, urgencia, lectura, descripcion, taller_id, monto_estimado)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id::int AS id`,
      [equipoId, lugarId, solicitanteId, fecha, tipo, urgencia, lectura, descripcion, tallerId, montoEstimado],
    );
  }

  insertarTareaDeSolicitud(c: PoolClient, solicitudId: number | null, tareaId: number | null): Promise<QueryResult> {
    return c.query(`INSERT INTO prop_solicitud_mant_tarea (solicitud_id, tarea_id) VALUES ($1,$2)`, [
      solicitudId,
      tareaId,
    ]);
  }

  datosParaCancelar(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(
      `SELECT lugar_id::int AS l, solicitante_id::int AS s, estado FROM prop_solicitud_mant WHERE id = $1`,
      [id],
    );
  }

  cancelar(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`UPDATE prop_solicitud_mant SET estado = 'cancelada' WHERE id = $1`, [id]);
  }

  reenviar(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`UPDATE prop_solicitud_mant SET estado = 'enviada' WHERE id = $1`, [id]);
  }

  datosParaResolver(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(
      `SELECT solicitante_id::int AS s, estado, monto_estimado::float8 AS monto FROM prop_solicitud_mant WHERE id = $1`,
      [id],
    );
  }

  resolver(
    c: PoolClient,
    estado: 'aprobada' | 'observada' | 'rechazada',
    montoAprobado: unknown,
    motivo: string | null,
    revisadoPor: number | null,
    id: number | null,
  ): Promise<QueryResult> {
    return c.query(
      `UPDATE prop_solicitud_mant SET estado = $1, monto_aprobado = $2, motivo = $3, revisado_por = $4, revisado_en = NOW() WHERE id = $5`,
      [estado, montoAprobado, motivo, revisadoPor, id],
    );
  }
}
