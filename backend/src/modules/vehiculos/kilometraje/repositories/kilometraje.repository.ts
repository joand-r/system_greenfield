import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { Fila } from '@/database/fila';
import type { FilaHoja } from '../domain/hoja';
import type { EstadoLectura, LecturaEntrada, MotivoRevision } from '../domain/lecturas';

export interface VehiculoPlaca {
  activoId: number;
  placa: string;
}

export interface FilaGuardada extends FilaHoja {
  activoId: number | null;
}

const SINCRONIZACIONES_GUARDADAS = 50;

@Injectable()
export class KilometrajeRepository {
  constructor(private readonly db: DatabaseService) {}

  async vehiculosPorPlaca(): Promise<VehiculoPlaca[]> {
    const r = await this.db.query(
      `SELECT a.id::int AS "activoId", upper(regexp_replace(mo.placa, '[^A-Za-z0-9]', '', 'g')) AS placa
         FROM activo a JOIN motorizados mo ON mo.activo_id = a.id
        WHERE a.tipo_activo = 'VEHICULO' AND mo.placa IS NOT NULL AND mo.placa <> ''`,
    );
    return r.rows;
  }

  async guardarFilas(filas: FilaGuardada[]): Promise<number> {
    if (!filas.length) return 0;
    const r = await this.db.query(
      `INSERT INTO lectura_km (fuente_id, placa, activo_id, km, fecha, responsable)
       SELECT * FROM unnest($1::text[], $2::text[], $3::bigint[], $4::int[], $5::date[], $6::text[])
       ON CONFLICT (fuente_id) DO UPDATE
          SET placa = EXCLUDED.placa, activo_id = EXCLUDED.activo_id, km = EXCLUDED.km, fecha = EXCLUDED.fecha, responsable = EXCLUDED.responsable
        WHERE (lectura_km.placa, lectura_km.activo_id, lectura_km.km, lectura_km.fecha, lectura_km.responsable)
              IS DISTINCT FROM (EXCLUDED.placa, EXCLUDED.activo_id, EXCLUDED.km, EXCLUDED.fecha, EXCLUDED.responsable)
       RETURNING (xmax = 0) AS nueva`,
      [
        filas.map((f) => f.fuenteId),
        filas.map((f) => f.placa),
        filas.map((f) => f.activoId),
        filas.map((f) => f.km),
        filas.map((f) => f.fecha),
        filas.map((f) => f.responsable),
      ],
    );
    return r.rows.filter((x) => x.nueva).length;
  }

  async contarLecturas(): Promise<number> {
    const r = await this.db.query(`SELECT count(*)::int AS n FROM lectura_km`);
    return r.rows[0].n;
  }

  async contarAusentes(fuenteIds: string[]): Promise<number> {
    const r = await this.db.query(`SELECT count(*)::int AS n FROM lectura_km WHERE NOT (fuente_id = ANY($1::text[]))`, [
      fuenteIds,
    ]);
    return r.rows[0].n;
  }

  async eliminarAusentes(fuenteIds: string[]): Promise<number> {
    const r = await this.db.query(`DELETE FROM lectura_km WHERE NOT (fuente_id = ANY($1::text[])) RETURNING id`, [
      fuenteIds,
    ]);
    return r.rowCount ?? 0;
  }

  async lecturasParaEvaluar(): Promise<LecturaEntrada[]> {
    const r = await this.db.query(
      `SELECT id::int AS id, activo_id::int AS "activoId", placa, km, to_char(fecha, 'YYYY-MM-DD') AS fecha, fuente_id AS "fuenteId", revision
         FROM lectura_km`,
    );
    return r.rows;
  }

  async estadosActuales(): Promise<{ id: number; estado: EstadoLectura; motivo: MotivoRevision | null }[]> {
    const r = await this.db.query(`SELECT id::int AS id, estado, motivo FROM lectura_km`);
    return r.rows;
  }

  async actualizarEstados(
    cambios: { id: number; estado: EstadoLectura; motivo: MotivoRevision | null }[],
  ): Promise<void> {
    if (!cambios.length) return;
    await this.db.query(
      `UPDATE lectura_km l SET estado = c.estado, motivo = c.motivo
         FROM unnest($1::bigint[], $2::text[], $3::text[]) AS c(id, estado, motivo)
        WHERE l.id = c.id`,
      [cambios.map((c) => c.id), cambios.map((c) => c.estado), cambios.map((c) => c.motivo)],
    );
  }

  async resumenVehiculos(activoId?: number): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT v.id::int AS id, v.placa, v.nombre, v.modelo, v.situacion, v.comercial_actual AS "asignadoA",
              CASE WHEN v.kilometraje_fecha IS NULL THEN NULL ELSE v.kilometraje_actual END::int AS km,
              to_char(v.kilometraje_fecha, 'YYYY-MM-DD') AS "fechaUltima", v.kilometraje_fuente AS "fuenteKm",
              CASE WHEN v.kilometraje_fuente = 'COMBUSTIBLE' THEN ult.responsable END AS "responsableUltimo",
              (SELECT count(*)::int FROM lectura_km p WHERE p.activo_id = v.id AND p.estado = 'REVISAR') AS pendientes
         FROM v_vehiculos_control v
         LEFT JOIN LATERAL (
              SELECT l.responsable FROM lectura_km l
               WHERE l.activo_id = v.id AND l.estado = 'VALIDA' ORDER BY l.fecha DESC, l.fuente_id DESC LIMIT 1) ult ON true
        WHERE ${activoId == null ? 'v.entrega_actual_id IS NOT NULL' : 'v.id = $1'}
        ORDER BY v.placa`,
      activoId == null ? [] : [activoId],
    );
    return r.rows;
  }

  async contarPorRevisar(): Promise<number> {
    const r = await this.db.query(`SELECT count(*)::int AS n FROM lectura_km WHERE estado = 'REVISAR'`);
    return r.rows[0].n;
  }

  async porRevisar(limite: number): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT l.id::int AS id, l.fuente_id AS "fuenteId", l.placa, l.km, to_char(l.fecha, 'YYYY-MM-DD') AS fecha, l.responsable, l.motivo,
              l.activo_id::int AS "activoId", a.nombre AS vehiculo,
              ant.km AS "kmAnterior", ant.fecha AS "fechaAnterior", sig.km AS "kmSiguiente", sig.fecha AS "fechaSiguiente"
         FROM lectura_km l
         LEFT JOIN activo a ON a.id = l.activo_id
         LEFT JOIN LATERAL (
           SELECT p.km, to_char(p.fecha, 'YYYY-MM-DD') AS fecha FROM lectura_km p
            WHERE p.activo_id = l.activo_id AND p.estado = 'VALIDA' AND (p.fecha, p.fuente_id) < (l.fecha, l.fuente_id)
            ORDER BY p.fecha DESC, p.fuente_id DESC LIMIT 1) ant ON true
         LEFT JOIN LATERAL (
           SELECT p.km, to_char(p.fecha, 'YYYY-MM-DD') AS fecha FROM lectura_km p
            WHERE p.activo_id = l.activo_id AND p.estado = 'VALIDA' AND (p.fecha, p.fuente_id) > (l.fecha, l.fuente_id)
            ORDER BY p.fecha ASC, p.fuente_id ASC LIMIT 1) sig ON true
        WHERE l.estado = 'REVISAR' ORDER BY l.fecha DESC, l.id DESC LIMIT ${limite}`,
    );
    return r.rows;
  }

  async historial(activoId: number, limite: number): Promise<Fila[]> {
    const r = await this.db.query(
      `WITH validas AS (
         SELECT id, km - LAG(km) OVER (ORDER BY fecha, fuente_id) AS recorridos
           FROM lectura_km WHERE activo_id = $1 AND estado = 'VALIDA' AND km IS NOT NULL)
       SELECT l.id::int AS id, l.fuente_id AS "fuenteId", l.placa, l.km, to_char(l.fecha, 'YYYY-MM-DD') AS fecha,
              l.responsable, l.estado, l.motivo, l.revision, v.recorridos::int AS recorridos
         FROM lectura_km l LEFT JOIN validas v ON v.id = l.id
        WHERE l.activo_id = $1 ORDER BY l.fecha DESC, l.fuente_id DESC LIMIT ${limite}`,
      [activoId],
    );
    return r.rows;
  }

  async cargas(desde: string, hasta: string, limite: number): Promise<Fila[]> {
    const r = await this.db.query(
      `WITH validas AS (
         SELECT id, km - LAG(km) OVER (PARTITION BY activo_id ORDER BY fecha, fuente_id) AS recorridos
           FROM lectura_km WHERE estado = 'VALIDA' AND activo_id IS NOT NULL AND km IS NOT NULL)
       SELECT l.id::int AS id, l.activo_id::int AS "activoId", coalesce(mo.placa, l.placa) AS placa, a.nombre AS vehiculo,
              to_char(l.fecha, 'YYYY-MM-DD') AS fecha, l.km, l.responsable, l.estado, v.recorridos::int AS recorridos
         FROM lectura_km l
         JOIN activo a ON a.id = l.activo_id
         LEFT JOIN motorizados mo ON mo.activo_id = a.id
         LEFT JOIN validas v ON v.id = l.id
        WHERE l.estado <> 'DESCARTADA' AND l.fecha BETWEEN $1::date AND $2::date
        ORDER BY l.fecha DESC, l.fuente_id DESC LIMIT ${limite}`,
      [desde, hasta],
    );
    return r.rows;
  }

  async marcarRevision(
    id: number,
    revision: 'APROBADA' | 'DESCARTADA' | null,
    usuarioId: number | null,
  ): Promise<boolean> {
    const r = await this.db.query(`UPDATE lectura_km SET revision = $2, revisada_por = $3 WHERE id = $1`, [
      id,
      revision,
      usuarioId,
    ]);
    return (r.rowCount ?? 0) > 0;
  }

  async abrirSincronizacion(origen: 'MANUAL' | 'AUTO', usuarioId: number | null): Promise<number> {
    const r = await this.db.query(
      `INSERT INTO lectura_km_sync (origen, usuario_id) VALUES ($1, $2) RETURNING id::int AS id`,
      [origen, usuarioId],
    );
    return r.rows[0].id;
  }

  async cerrarSincronizacion(
    id: number,
    leidas: number | null,
    nuevas: number | null,
    error: string | null,
  ): Promise<void> {
    await this.db.query(
      `UPDATE lectura_km_sync SET terminada_en = CURRENT_TIMESTAMP, leidas = $2, nuevas = $3, error = $4 WHERE id = $1`,
      [id, leidas, nuevas, error],
    );
    await this.db.query(
      `DELETE FROM lectura_km_sync
        WHERE id < COALESCE((SELECT min(id) FROM (SELECT id FROM lectura_km_sync ORDER BY id DESC LIMIT $1) recientes), 0)
          AND id IS DISTINCT FROM (SELECT id FROM lectura_km_sync WHERE error IS NULL AND terminada_en IS NOT NULL ORDER BY id DESC LIMIT 1)`,
      [SINCRONIZACIONES_GUARDADAS],
    );
  }

  async ultimaSincronizacion(): Promise<Fila | null> {
    const r = await this.db.query(
      `SELECT to_char(iniciada_en AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "iniciadaEn", to_char(terminada_en AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "terminadaEn",
              origen, leidas, nuevas, error
         FROM lectura_km_sync WHERE terminada_en IS NOT NULL ORDER BY id DESC LIMIT 1`,
    );
    return r.rows[0] ?? null;
  }

  async ultimaSincronizacionCorrecta(): Promise<Date | null> {
    const r = await this.db.query(
      `SELECT max(terminada_en) AS fin FROM lectura_km_sync WHERE error IS NULL AND terminada_en IS NOT NULL`,
    );
    return r.rows[0]?.fin ?? null;
  }
}
