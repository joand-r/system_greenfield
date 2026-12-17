import { Injectable } from '@nestjs/common';
import { PoolClient } from 'pg';
import { DatabaseService } from '@/database/database.service';

/** Una consulta se puede correr suelta o dentro de una transacción */
type Q = { query: (text: string, params?: any[]) => Promise<any> };

const CAJA_SELECT = `
  SELECT c.id::int AS id, c.nombre, c.lugar_id::int AS lugar_id, l.nombre AS lugar, c.responsable_id::int AS responsable_id, p.nombre AS responsable, c.activa,
         s.fondo::float8 AS fondo, s.gastado::float8 AS gastado, s.repuesto::float8 AS repuesto,
         s.pendiente_reponer::float8 AS pendiente_reponer, s.saldo::float8 AS saldo
    FROM caja_chica c
    JOIN lugar l ON l.id = c.lugar_id
    JOIN personal p ON p.id = c.responsable_id
    JOIN v_caja_saldo s ON s.caja_id = c.id`;

const GASTO_SELECT = `
  SELECT g.id::int AS id, g.caja_id::int AS caja_id, g.fecha::text AS fecha, g.tipo_gasto_id::int AS tipo_gasto_id, t.nombre AS tipo_gasto,
         g.origen, g.destino, g.detalle, g.monto::float8 AS monto, g.estado, g.reposicion_id::int AS reposicion_id,
         g.registrado_por::int AS registrado_por, u.nombre AS registrado_por_nombre, g.created_at,
         g.motivo_anulacion, g.anulado_at,
         (SELECT cf.numero FROM caja_recibo_comprobante cf WHERE cf.gasto_id = g.id AND cf.tipo = 'FACTURA') AS factura_numero,
         (SELECT cr.numero FROM caja_recibo_comprobante cr WHERE cr.gasto_id = g.id AND cr.tipo = 'RECIBO') AS recibo_numero,
         COALESCE((SELECT cr.es_generado FROM caja_recibo_comprobante cr WHERE cr.gasto_id = g.id AND cr.tipo = 'RECIBO'), FALSE) AS recibo_generado,
         (SELECT cr.concepto FROM caja_recibo_comprobante cr WHERE cr.gasto_id = g.id AND cr.tipo = 'RECIBO' AND cr.es_generado) AS recibo_concepto,
         (SELECT cr.pago FROM caja_recibo_comprobante cr WHERE cr.gasto_id = g.id AND cr.tipo = 'RECIBO' AND cr.es_generado) AS recibo_pago,
         (SELECT pa.nombre FROM caja_aprobacion ap
            JOIN caja_aprobador ca ON ca.id = ap.aprobador_id
            JOIN personal pa ON pa.id = ca.personal_id
           WHERE ap.gasto_id = g.id) AS aprobado_por
    FROM caja_gasto g
    JOIN tipo_gasto t ON t.id = g.tipo_gasto_id
    JOIN usuario u ON u.id = g.registrado_por`;

@Injectable()
export class CajaChicaRepository {
  constructor(private readonly db: DatabaseService) {}

  async transaccion<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      const r = await fn(client);
      await client.query('COMMIT');
      return r;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }

  // ── Quién es quién ──
  async personalIdDeUsuario(usuarioId: number): Promise<number | null> {
    const r = await this.db.query('SELECT personal_id FROM usuario WHERE id = $1', [usuarioId]);
    return r.rows[0]?.personal_id != null ? Number(r.rows[0].personal_id) : null;
  }

  // ── Cajas ──
  /** `todas`: ve todas las cajas; si no, solo las que tienen a `personalId` como responsable */
  async cajas(f: { todas: boolean; personalId: number | null; soloActivas: boolean }) {
    if (!f.todas && f.personalId == null) return [];
    const r = await this.db.query(
      `${CAJA_SELECT}
        WHERE ($1::boolean OR c.responsable_id = $2) AND ($3::boolean = FALSE OR c.activa)
        ORDER BY l.nombre, c.nombre`,
      [f.todas, f.personalId, f.soloActivas],
    );
    return r.rows;
  }

  async cajaPorId(id: number) {
    const r = await this.db.query(`${CAJA_SELECT} WHERE c.id = $1`, [id]);
    return r.rows[0] || null;
  }

  async crearCaja(c: Q, d: { nombre: string; lugar_id: number; responsable_id: number; fondo: number }): Promise<number> {
    const r = await c.query(
      'INSERT INTO caja_chica (nombre, lugar_id, responsable_id, fondo) VALUES ($1, $2, $3, $4) RETURNING id',
      [d.nombre.trim(), d.lugar_id, d.responsable_id, d.fondo],
    );
    return Number(r.rows[0].id);
  }

  async actualizarCaja(c: Q, id: number, d: { nombre: string; lugar_id: number; responsable_id: number; fondo: number; activa: boolean }) {
    await c.query(
      'UPDATE caja_chica SET nombre = $1, lugar_id = $2, responsable_id = $3, fondo = $4, activa = $5 WHERE id = $6',
      [d.nombre.trim(), d.lugar_id, d.responsable_id, d.fondo, d.activa, id],
    );
  }

  // ── Aprobadores ──
  async aprobadores(cajaId: number, soloActivos: boolean) {
    const r = await this.db.query(
      `SELECT a.id::int AS id, a.caja_id::int AS caja_id, a.personal_id::int AS personal_id, p.nombre, p.cargo, a.activo
         FROM caja_aprobador a JOIN v_personal p ON p.id = a.personal_id
        WHERE a.caja_id = $1 AND ($2::boolean = FALSE OR a.activo)
        ORDER BY p.nombre`,
      [cajaId, soloActivos],
    );
    return r.rows;
  }

  async aprobadorPorId(id: number) {
    const r = await this.db.query('SELECT id::int AS id, caja_id::int AS caja_id, personal_id::int AS personal_id, activo FROM caja_aprobador WHERE id = $1', [id]);
    return r.rows[0] || null;
  }

  async agregarAprobador(cajaId: number, personalId: number) {
    const r = await this.db.query(
      `INSERT INTO caja_aprobador (caja_id, personal_id) VALUES ($1, $2)
       ON CONFLICT (caja_id, personal_id) DO UPDATE SET activo = TRUE RETURNING id`,
      [cajaId, personalId],
    );
    return Number(r.rows[0].id);
  }

  async fijarAprobadorActivo(id: number, activo: boolean) {
    await this.db.query('UPDATE caja_aprobador SET activo = $1 WHERE id = $2', [activo, id]);
  }

  // ── Tipos de gasto y parámetros ──
  async tiposGasto(soloActivos: boolean) {
    const r = await this.db.query(
      `SELECT id::int AS id, nombre, pide_origen_destino, activo, orden FROM tipo_gasto
        WHERE $1::boolean = FALSE OR activo ORDER BY orden, nombre`,
      [soloActivos],
    );
    return r.rows;
  }

  async tipoGastoPorId(id: number) {
    const r = await this.db.query('SELECT id::int AS id, nombre, pide_origen_destino, activo FROM tipo_gasto WHERE id = $1', [id]);
    return r.rows[0] || null;
  }

  async crearTipoGasto(d: { nombre: string; pide_origen_destino: boolean; orden: number }) {
    const r = await this.db.query(
      'INSERT INTO tipo_gasto (nombre, pide_origen_destino, orden) VALUES ($1, $2, $3) RETURNING id::int AS id, nombre, pide_origen_destino, activo, orden',
      [d.nombre.trim(), d.pide_origen_destino, d.orden],
    );
    return r.rows[0];
  }

  async actualizarTipoGasto(id: number, d: { nombre: string; pide_origen_destino: boolean; activo: boolean; orden: number }) {
    const r = await this.db.query(
      `UPDATE tipo_gasto SET nombre = $1, pide_origen_destino = $2, activo = $3, orden = $4 WHERE id = $5
       RETURNING id::int AS id, nombre, pide_origen_destino, activo, orden`,
      [d.nombre.trim(), d.pide_origen_destino, d.activo, d.orden, id],
    );
    return r.rows[0] || null;
  }

  async parametro(clave: string): Promise<number> {
    const r = await this.db.query('SELECT valor::float8 AS valor FROM caja_parametro WHERE clave = $1', [clave]);
    return r.rows[0] ? Number(r.rows[0].valor) : 0;
  }

  async fijarParametro(clave: string, valor: number) {
    await this.db.query(
      `INSERT INTO caja_parametro (clave, valor) VALUES ($1, $2)
       ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor`,
      [clave, valor],
    );
  }

  /** Lugares y personal activo para los selectores de configuración */
  async opcionesConfig() {
    const [lugares, personal] = await Promise.all([
      this.db.query('SELECT id::int AS id, nombre FROM lugar ORDER BY nombre'),
      this.db.query("SELECT id::int AS id, nombre, cargo FROM v_personal WHERE estado = 'ACTIVO' ORDER BY nombre"),
    ]);
    return { lugares: lugares.rows, personal: personal.rows };
  }

  // ── Gastos ──
  async gastos(f: { cajaId: number; desde?: string | null; hasta?: string | null; estado?: string | null; soloPendientes?: boolean }) {
    const r = await this.db.query(
      `${GASTO_SELECT}
        WHERE g.caja_id = $1
          AND ($2::date IS NULL OR g.fecha >= $2::date)
          AND ($3::date IS NULL OR g.fecha <= $3::date)
          AND ($4::text IS NULL OR g.estado = $4)
          AND ($5::boolean = FALSE OR (g.reposicion_id IS NULL AND g.estado = 'VIGENTE'))
        ORDER BY g.fecha DESC, g.id DESC
        LIMIT 1000`,
      [f.cajaId, f.desde || null, f.hasta || null, f.estado || null, !!f.soloPendientes],
    );
    return r.rows;
  }

  async gastoPorId(id: number, q: Q = this.db) {
    const r = await q.query(`${GASTO_SELECT} WHERE g.id = $1`, [id]);
    return r.rows[0] || null;
  }

  async insertarGasto(c: Q, d: {
    caja_id: number; fecha: string; tipo_gasto_id: number; origen: string | null; destino: string | null;
    detalle: string; monto: number; registrado_por: number;
  }): Promise<number> {
    const r = await c.query(
      `INSERT INTO caja_gasto (caja_id, fecha, tipo_gasto_id, origen, destino, detalle, monto, registrado_por)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [d.caja_id, d.fecha, d.tipo_gasto_id, d.origen, d.destino, d.detalle.trim(), d.monto, d.registrado_por],
    );
    return Number(r.rows[0].id);
  }

  /**
   * Guarda la constancia del gasto. Si es un recibo generado por la empresa, toma el siguiente número de la serie única
   * (se imprime con 6 dígitos) y guarda el concepto que escribió quien registra. Devuelve el número del recibo generado.
   */
  async insertarComprobante(
    c: Q, gastoId: number, tipo: 'FACTURA' | 'RECIBO', numero: string | null, esGenerado: boolean, concepto: string | null = null, pago: object | null = null,
  ): Promise<string | null> {
    let serie: number | null = null;
    let num = numero;
    if (esGenerado) {
      const s = await c.query("SELECT nextval('caja_recibo_serie_seq')::int AS n");
      serie = s.rows[0].n;
      num = String(serie).padStart(6, '0');
    }
    await c.query(
      'INSERT INTO caja_recibo_comprobante (gasto_id, tipo, numero, es_generado, concepto, serie, pago) VALUES ($1, $2, $3, $4, $5, $6, $7)',
      [gastoId, tipo, num, esGenerado, esGenerado ? concepto : null, serie, esGenerado && pago ? JSON.stringify(pago) : null],
    );
    return esGenerado ? num : null;
  }

  async insertarAprobacion(c: Q, gastoId: number, aprobadorId: number, usuarioId: number) {
    await c.query(
      'INSERT INTO caja_aprobacion (gasto_id, aprobador_id, registrado_por) VALUES ($1, $2, $3)',
      [gastoId, aprobadorId, usuarioId],
    );
  }

  async anularGasto(c: Q, id: number, motivo: string, usuarioId: number) {
    await c.query(
      `UPDATE caja_gasto SET estado = 'ANULADO', motivo_anulacion = $1, anulado_por = $2, anulado_at = CURRENT_TIMESTAMP WHERE id = $3`,
      [motivo.trim(), usuarioId, id],
    );
  }

  // ── Reposiciones ──
  /** Gastos vigentes sin reponer con fecha hasta el último día del mes `periodo` (AAAA-MM) */
  async pendientesHastaPeriodo(cajaId: number, periodo: string, q: Q = this.db): Promise<{ n: number; total: number }> {
    const r = await q.query(
      `SELECT COUNT(*)::int AS n, COALESCE(SUM(monto), 0)::float8 AS total
         FROM caja_gasto
        WHERE caja_id = $1 AND estado = 'VIGENTE' AND reposicion_id IS NULL
          AND fecha <= ((($2 || '-01')::date + INTERVAL '1 month') - INTERVAL '1 day')::date`,
      [cajaId, periodo],
    );
    return r.rows[0];
  }

  async insertarReposicion(c: Q, d: { caja_id: number; periodo: string; monto: number; nota: string | null; registrado_por: number }): Promise<number> {
    const r = await c.query(
      'INSERT INTO caja_reposicion (caja_id, periodo, monto, nota, registrado_por) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [d.caja_id, d.periodo, d.monto, d.nota, d.registrado_por],
    );
    return Number(r.rows[0].id);
  }

  async cerrarGastos(c: Q, cajaId: number, periodo: string, reposicionId: number): Promise<number> {
    const r = await c.query(
      `UPDATE caja_gasto SET reposicion_id = $3
        WHERE caja_id = $1 AND estado = 'VIGENTE' AND reposicion_id IS NULL
          AND fecha <= ((($2 || '-01')::date + INTERVAL '1 month') - INTERVAL '1 day')::date`,
      [cajaId, periodo, reposicionId],
    );
    return r.rowCount ?? 0;
  }

  async historialReposiciones(cajaId: number) {
    const r = await this.db.query(
      `SELECT r.id::int AS id, r.caja_id::int AS caja_id, r.periodo, r.fecha::text AS fecha, r.monto::float8 AS monto, r.nota,
              u.nombre AS registrado_por_nombre,
              (SELECT COUNT(*)::int FROM caja_gasto g WHERE g.reposicion_id = r.id) AS gastos,
              (SELECT COALESCE(SUM(g.monto), 0)::float8 FROM caja_gasto g WHERE g.reposicion_id = r.id) AS gastado
         FROM caja_reposicion r JOIN usuario u ON u.id = r.registrado_por
        WHERE r.caja_id = $1 ORDER BY r.periodo DESC, r.id DESC`,
      [cajaId],
    );
    return r.rows;
  }

  // ── Rendición mensual (formulario FOR-CON-01) ──
  /** Firmantes y datos del formulario: revisado_por, aprobado_por, codigo, revision, emision */
  async rendicionConfig(): Promise<Record<string, string>> {
    const r = await this.db.query('SELECT clave, valor FROM caja_rendicion_config');
    return Object.fromEntries(r.rows.map((f: any) => [f.clave, f.valor]));
  }

  /** Reposiciones que Caja registró a la caja entre `desde` y `hasta` (AAAA-MM-DD, ambos incluidos) */
  async reposicionesDeCajaEntre(cajaId: number, desde: string, hasta: string) {
    const r = await this.db.query(
      `SELECT id::int AS id, fecha::text AS fecha, monto::float8 AS monto
         FROM caja_reposicion
        WHERE caja_id = $1 AND fecha >= $2::date AND fecha <= $3::date
        ORDER BY fecha, id`,
      [cajaId, desde, hasta],
    );
    return r.rows;
  }

  /** Fecha del primer gasto vigente de la caja (AAAA-MM-DD), o null si no tiene */
  async primerGastoFecha(cajaId: number): Promise<string | null> {
    const r = await this.db.query("SELECT MIN(fecha)::text AS f FROM caja_gasto WHERE caja_id = $1 AND estado = 'VIGENTE'", [cajaId]);
    return r.rows[0]?.f ?? null;
  }

  /** Saldo de la caja ANTES de `fecha` (AAAA-MM-DD): fondo + reposiciones − gastos vigentes anteriores a esa fecha */
  async saldoAntesDe(cajaId: number, fecha: string): Promise<number> {
    const r = await this.db.query(
      `SELECT (c.fondo
               + COALESCE((SELECT SUM(monto) FROM caja_reposicion WHERE caja_id = c.id AND fecha < $2::date), 0)
               - COALESCE((SELECT SUM(monto) FROM caja_gasto WHERE caja_id = c.id AND estado = 'VIGENTE' AND fecha < $2::date), 0))::float8 AS saldo
         FROM caja_chica c WHERE c.id = $1`,
      [cajaId, fecha],
    );
    return r.rows[0] ? Number(r.rows[0].saldo) : 0;
  }

  /** Por caja activa, en el mes `mes`: lo gastado y los gastos MAYORES al límite (para los colores de alerta) */
  async resumenCajasMes(mes: string, limite: number) {
    const r = await this.db.query(
      `SELECT c.id::int AS caja_id, c.nombre AS caja, l.nombre AS lugar, p.nombre AS responsable, c.fondo::float8 AS fondo,
              COALESCE(SUM(g.monto), 0)::float8 AS gastado,
              COUNT(g.id) FILTER (WHERE g.monto > $2)::int AS mayores,
              COALESCE(SUM(g.monto) FILTER (WHERE g.monto > $2), 0)::float8 AS monto_mayores
         FROM caja_chica c
         JOIN lugar l ON l.id = c.lugar_id
         JOIN personal p ON p.id = c.responsable_id
         LEFT JOIN caja_gasto g ON g.caja_id = c.id AND g.estado = 'VIGENTE'
                               AND g.fecha >= ($1 || '-01')::date AND g.fecha < (($1 || '-01')::date + INTERVAL '1 month')
        WHERE c.activa
        GROUP BY c.id, l.nombre, p.nombre
        ORDER BY c.nombre`,
      [mes, limite],
    );
    return r.rows;
  }

  // ── Dashboard (Inicio de Caja chica) ──
  /** Gastos vigentes agrupados por mes, caja y tipo, desde `desde` (AAAA-MM-DD) */
  async gastoMensual(cajaIds: number[], desde: string) {
    const r = await this.db.query(
      `SELECT to_char(g.fecha, 'YYYY-MM') AS mes, g.caja_id::int AS caja_id, t.nombre AS tipo,
              SUM(g.monto)::float8 AS monto, COUNT(*)::int AS n
         FROM caja_gasto g JOIN tipo_gasto t ON t.id = g.tipo_gasto_id
        WHERE g.estado = 'VIGENTE' AND g.caja_id = ANY($1::bigint[]) AND g.fecha >= $2::date
        GROUP BY 1, 2, 3`,
      [cajaIds, desde],
    );
    return r.rows;
  }

  /** Gasto vigente de cada día entre dos fechas */
  async gastoDiario(cajaIds: number[], desde: string, hasta: string) {
    const r = await this.db.query(
      `SELECT g.fecha::text AS fecha, SUM(g.monto)::float8 AS monto
         FROM caja_gasto g
        WHERE g.estado = 'VIGENTE' AND g.caja_id = ANY($1::bigint[]) AND g.fecha >= $2::date AND g.fecha <= $3::date
        GROUP BY g.fecha ORDER BY g.fecha`,
      [cajaIds, desde, hasta],
    );
    return r.rows;
  }

  /** Los `n` gastos vigentes más grandes entre dos fechas */
  async mayoresGastos(cajaIds: number[], desde: string, hasta: string, n: number) {
    const r = await this.db.query(
      `SELECT g.id::int AS id, g.fecha::text AS fecha, c.id::int AS caja_id, c.nombre AS caja, t.nombre AS tipo, g.detalle, g.monto::float8 AS monto
         FROM caja_gasto g JOIN caja_chica c ON c.id = g.caja_id JOIN tipo_gasto t ON t.id = g.tipo_gasto_id
        WHERE g.estado = 'VIGENTE' AND g.caja_id = ANY($1::bigint[]) AND g.fecha >= $2::date AND g.fecha <= $3::date
        ORDER BY g.monto DESC, g.id DESC LIMIT $4`,
      [cajaIds, desde, hasta, n],
    );
    return r.rows;
  }

  /** Lo repuesto por Caja, por mes (según la fecha en que se registró la reposición) */
  async reposicionesPorMes(cajaIds: number[], desde: string) {
    const r = await this.db.query(
      `SELECT to_char(fecha, 'YYYY-MM') AS mes, SUM(monto)::float8 AS monto, COUNT(*)::int AS n
         FROM caja_reposicion WHERE caja_id = ANY($1::bigint[]) AND fecha >= $2::date GROUP BY 1`,
      [cajaIds, desde],
    );
    return r.rows;
  }

  /** Cuántos gastos se anularon entre dos fechas (fecha del gasto) */
  async anuladosEntre(cajaIds: number[], desde: string, hasta: string): Promise<number> {
    const r = await this.db.query(
      `SELECT COUNT(*)::int AS n FROM caja_gasto WHERE estado = 'ANULADO' AND caja_id = ANY($1::bigint[]) AND fecha >= $2::date AND fecha <= $3::date`,
      [cajaIds, desde, hasta],
    );
    return r.rows[0]?.n ?? 0;
  }

  // ── Alertas programadas (ver alertas/caja-alertas.reglas.ts) ──
  /** Gastos vigentes entre dos fechas con su tipo; `cajaIds` null = todas las cajas */
  async gastosParaAlertas(desde: string, hasta: string, cajaIds: number[] | null) {
    const r = await this.db.query(
      `SELECT g.id::int AS id, g.caja_id::int AS caja_id, g.fecha::text AS fecha, g.detalle, g.monto::float8 AS monto,
              t.nombre AS tipo_gasto, t.pide_origen_destino AS es_ruta
         FROM caja_gasto g JOIN tipo_gasto t ON t.id = g.tipo_gasto_id
        WHERE g.estado = 'VIGENTE' AND g.fecha >= $1::date AND g.fecha <= $2::date
          AND ($3::bigint[] IS NULL OR g.caja_id = ANY($3::bigint[]))
        ORDER BY g.caja_id, g.fecha, g.id`,
      [desde, hasta, cajaIds],
    );
    return r.rows;
  }

  /** Saldo de cada caja ANTES de `fecha`: fondo + reposiciones − gastos vigentes anteriores a esa fecha */
  async saldosAntesDe(fecha: string, cajaIds: number[] | null): Promise<Map<number, number>> {
    const r = await this.db.query(
      `SELECT c.id::int AS caja_id,
              (c.fondo
               + COALESCE((SELECT SUM(monto) FROM caja_reposicion WHERE caja_id = c.id AND fecha < $1::date), 0)
               - COALESCE((SELECT SUM(monto) FROM caja_gasto WHERE caja_id = c.id AND estado = 'VIGENTE' AND fecha < $1::date), 0))::float8 AS saldo
         FROM caja_chica c WHERE ($2::bigint[] IS NULL OR c.id = ANY($2::bigint[]))`,
      [fecha, cajaIds],
    );
    return new Map(r.rows.map((f: any) => [Number(f.caja_id), Number(f.saldo)]));
  }

  /** Catálogo de activos (nombre, tipo y código) para reconocer compras de activos */
  async catalogoActivos(): Promise<{ nombre: string; tipo_activo: string; codigo: string | null }[]> {
    const r = await this.db.query('SELECT nombre, tipo_activo, codigo FROM activo');
    return r.rows;
  }
}
