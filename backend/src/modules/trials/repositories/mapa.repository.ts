import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { CampaniaDto, FaseDto, LoteDto } from '../dto/trials.dto';

@Injectable()
export class MapaRepository {
  constructor(private readonly db: DatabaseService) {}

  // ───────────── Campañas ─────────────
  async campanias() {
    const r = await this.db.query(
      `SELECT id, nombre, ciclo, anio, to_char(fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio, to_char(fecha_fin, 'YYYY-MM-DD') AS fecha_fin, estado FROM trials.campania ORDER BY (estado = 'ACTIVA') DESC, anio DESC, ciclo DESC`,
    );
    return r.rows;
  }

  async crearCampania(dto: CampaniaDto) {
    const r = await this.db.query(
      `INSERT INTO trials.campania (nombre, ciclo, anio, fecha_inicio, fecha_fin) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [dto.nombre.trim(), dto.ciclo, dto.anio, dto.fecha_inicio || null, dto.fecha_fin || null],
    );
    return r.rows[0];
  }

  async actualizarCampania(id: number, dto: CampaniaDto) {
    const r = await this.db.query(
      `UPDATE trials.campania SET nombre = $1, ciclo = $2, anio = $3, fecha_inicio = $4, fecha_fin = $5 WHERE id = $6 RETURNING *`,
      [dto.nombre.trim(), dto.ciclo, dto.anio, dto.fecha_inicio || null, dto.fecha_fin || null, id],
    );
    return r.rows[0] || null;
  }

  /** Activa una campaña y cierra la que estaba vigente (solo una a la vez) */
  async activarCampania(id: number) {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      await client.query(`UPDATE trials.campania SET estado = 'CERRADA' WHERE estado = 'ACTIVA' AND id <> $1`, [id]);
      const r = await client.query(`UPDATE trials.campania SET estado = 'ACTIVA' WHERE id = $1 RETURNING *`, [id]);
      await client.query('COMMIT');
      return r.rows[0] || null;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }

  async cerrarCampania(id: number) {
    const r = await this.db.query(`UPDATE trials.campania SET estado = 'CERRADA' WHERE id = $1 RETURNING *`, [id]);
    return r.rows[0] || null;
  }

  async campaniaActivaId(): Promise<number | null> {
    const r = await this.db.query(`SELECT id FROM trials.campania WHERE estado = 'ACTIVA'`);
    return r.rows[0]?.id ?? null;
  }

  // ───────────── Centers ─────────────
  /** Centers con su imagen y cuántos lotes / parcelas tienen */
  async centers() {
    const r = await this.db.query(`
      SELECT l.id, l.nombre, l.inicial, c.zona, c.superficie_ha::float AS superficie_ha, c.suelo,
             c.imagen_url, c.imagen_ancho, c.imagen_alto,
             COALESCE((SELECT COUNT(*) FROM trials.lote x WHERE x.center_id = l.id), 0)::int AS total_lotes,
             COALESCE((SELECT COUNT(*) FROM trials.parcela_campo pc JOIN trials.lote x ON x.id = pc.lote_id WHERE x.center_id = l.id), 0)::int AS total_parcelas
        FROM center c JOIN lugar l ON l.id = c.lugar_id
       ORDER BY l.nombre`);
    return r.rows;
  }

  async center(id: number) {
    const r = await this.db.query(
      `SELECT l.id, l.nombre, l.inicial, c.zona, c.superficie_ha::float AS superficie_ha, c.suelo, c.descripcion,
              c.imagen_url, c.imagen_ancho, c.imagen_alto, pe.nombre AS responsable
         FROM center c JOIN lugar l ON l.id = c.lugar_id LEFT JOIN personal pe ON pe.id = c.responsable_id
        WHERE c.lugar_id = $1`,
      [id],
    );
    return r.rows[0] || null;
  }

  async guardarImagen(id: number, url: string, ancho: number, alto: number) {
    const r = await this.db.query(
      `UPDATE center SET imagen_url = $1, imagen_ancho = $2, imagen_alto = $3 WHERE lugar_id = $4 RETURNING lugar_id`,
      [url, ancho, alto, id],
    );
    return (r.rowCount ?? 0) > 0;
  }

  // ───────────── Mapa: lotes con fases y ocupación en una campaña ─────────────
  async lotes(centerId: number, campaniaId: number | null) {
    const r = await this.db.query(
      `SELECT l.id, l.center_id, l.numero, l.nombre, l.n_franjas, l.n_columnas, l.eje_franjas, l.contorno,
              l.superficie_ha::float AS superficie_ha, l.estado,
              COALESCE((SELECT json_agg(json_build_object('id', f.id, 'nombre', f.nombre, 'franja_desde', f.franja_desde,
                          'franja_hasta', f.franja_hasta, 'uso', f.uso, 'nota', f.nota) ORDER BY f.franja_desde)
                          FROM trials.lote_fase f WHERE f.lote_id = l.id AND f.campania_id = $2), '[]'::json) AS fases,
              (SELECT COUNT(*) FROM trials.parcela_campo pc WHERE pc.lote_id = l.id)::int AS parcelas_total
         FROM trials.lote l WHERE l.center_id = $1 ORDER BY l.numero`,
      [centerId, campaniaId],
    );
    return r.rows;
  }

  // ───────────── Lote: detalle y parcelas ─────────────
  async lote(id: number) {
    const r = await this.db.query(
      `SELECT id, center_id, numero, nombre, n_franjas, n_columnas, eje_franjas, contorno, superficie_ha::float AS superficie_ha, estado
         FROM trials.lote WHERE id = $1`,
      [id],
    );
    return r.rows[0] || null;
  }

  // ───────────── Edición (administrador) ─────────────
  async crearLote(centerId: number, dto: LoteDto) {
    const r = await this.db.query(
      `INSERT INTO trials.lote (center_id, numero, nombre, n_franjas, n_columnas, eje_franjas, contorno, superficie_ha)
       VALUES ($1, $2, $3, $4, COALESCE($5, 4), COALESCE($6, 'X'), $7::jsonb, $8) RETURNING id`,
      [centerId, dto.numero, dto.nombre?.trim() || null, dto.n_franjas, dto.n_columnas ?? null, dto.eje_franjas ?? null,
        JSON.stringify(dto.contorno), dto.superficie_ha ?? null],
    );
    return this.lote(r.rows[0].id);
  }

  async actualizarLote(id: number, dto: LoteDto) {
    const r = await this.db.query(
      `UPDATE trials.lote SET numero = $1, nombre = $2, n_franjas = $3, n_columnas = COALESCE($4, n_columnas),
              eje_franjas = COALESCE($5, eje_franjas), contorno = $6::jsonb, superficie_ha = $7, estado = COALESCE($8, estado)
        WHERE id = $9 RETURNING id`,
      [dto.numero, dto.nombre?.trim() || null, dto.n_franjas, dto.n_columnas ?? null, dto.eje_franjas ?? null,
        JSON.stringify(dto.contorno), dto.superficie_ha ?? null, dto.estado ?? null, id],
    );
    return r.rows[0] ? this.lote(id) : null;
  }

  async eliminarLote(id: number): Promise<boolean> {
    const r = await this.db.query('DELETE FROM trials.lote WHERE id = $1', [id]);
    return (r.rowCount ?? 0) > 0;
  }

  async crearFase(loteId: number, dto: FaseDto) {
    const r = await this.db.query(
      `INSERT INTO trials.lote_fase (campania_id, lote_id, nombre, franja_desde, franja_hasta, uso, nota)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [dto.campania_id, loteId, dto.nombre.trim(), dto.franja_desde, dto.franja_hasta, dto.uso, dto.nota?.trim() || null],
    );
    return r.rows[0];
  }

  async actualizarFase(id: number, dto: FaseDto) {
    const r = await this.db.query(
      `UPDATE trials.lote_fase SET campania_id = $1, nombre = $2, franja_desde = $3, franja_hasta = $4, uso = $5, nota = $6
        WHERE id = $7 RETURNING *`,
      [dto.campania_id, dto.nombre.trim(), dto.franja_desde, dto.franja_hasta, dto.uso, dto.nota?.trim() || null, id],
    );
    return r.rows[0] || null;
  }

  async eliminarFase(id: number): Promise<boolean> {
    const r = await this.db.query('DELETE FROM trials.lote_fase WHERE id = $1', [id]);
    return (r.rowCount ?? 0) > 0;
  }

  /** Copia las fases de una campaña a otra (para no armarlas de cero cada campaña) */
  async copiarFases(loteId: number, desdeCampania: number, haciaCampania: number) {
    const r = await this.db.query(
      `INSERT INTO trials.lote_fase (campania_id, lote_id, nombre, franja_desde, franja_hasta, uso, nota)
       SELECT $3, lote_id, nombre, franja_desde, franja_hasta, uso, nota FROM trials.lote_fase
        WHERE lote_id = $1 AND campania_id = $2 ORDER BY franja_desde`,
      [loteId, desdeCampania, haciaCampania],
    );
    return r.rowCount ?? 0;
  }
}
