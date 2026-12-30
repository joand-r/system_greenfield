import type { Fila } from '@/database/fila';
import type {
  ActividadBaseDto,
  DatosIncidencia,
  CrearPrestamoDto,
  CrearRevisionDto,
  CrearSiniestroDto,
  CrearMantenimientoDto,
  CrearEntregaDto,
  CrearBajaDto,
  ValidarMantenimientoDto,
} from '../dto/actividad.dto';
import { Injectable } from '@nestjs/common';
import { PoolClient } from 'pg';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';

export type TipoActividad =
  'PRESTAMO' | 'TRASPASO' | 'REVISION' | 'MANTENIMIENTO' | 'SINIESTRO' | 'ENTREGA' | 'BAJA' | 'INCIDENCIA';

@Injectable()
export class ControlVehicularRepository {
  constructor(
    private readonly db: DatabaseService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async buscarVehiculos(q?: string) {
    const t = (q || '').trim();
    const r = await this.db.query(
      `SELECT * FROM v_vehiculos_control
        WHERE $1 = '' OR placa ILIKE $2 OR codigo ILIKE $2 OR modelo ILIKE $2 OR nombre ILIKE $2
        ORDER BY placa LIMIT 50`,
      [t, `%${t}%`],
    );
    return r.rows;
  }

  async alertas(activoIds: number[]) {
    if (!activoIds.length) return [];
    const r = await this.db.query(
      'SELECT * FROM v_alertas_vehiculo WHERE activo_id = ANY($1::BIGINT[]) ORDER BY activo_id, tipo, servicio',
      [activoIds],
    );
    return r.rows;
  }

  async mantenimientoProximo(fraccion: number) {
    const r = await this.db.query(
      `SELECT v.id::int AS activo_id, v.placa, v.nombre, v.modelo, v.situacion, v.comercial_actual,
              tm.nombre AS servicio, r.cada_km::int AS cada_km, base.km::int AS km_base, lectura.km::int AS km_actual,
              (lectura.km - base.km)::int AS km_recorridos, (r.cada_km - (lectura.km - base.km))::int AS km_faltan,
              base.fecha AS fecha_base
         FROM v_vehiculos_control v
        CROSS JOIN regla_alerta_km r
         JOIN tipo_mantenimiento tm ON tm.id = r.tipo_mantenimiento_id
         LEFT JOIN LATERAL (SELECT t.id FROM tipo_mantenimiento t WHERE lower(t.nombre) = 'preventivo' LIMIT 1) tm_rut
           ON r.tipo_mantenimiento_id = (SELECT t2.id FROM tipo_mantenimiento t2 WHERE lower(t2.nombre) = 'cambio de aceite' LIMIT 1)
        CROSS JOIN LATERAL (
              SELECT av.kilometraje AS km, m.fecha_inicio::text AS fecha
                FROM actividad_vehicular av
                JOIN actividad_mantenimiento m ON m.actividad_id = av.id
                JOIN mantenimiento_detalle md ON md.mantenimiento_id = av.id
               WHERE av.activo_id = v.id AND av.estado = 'FINALIZADA'
                 AND md.tipo_mantenimiento_id = ANY (ARRAY[r.tipo_mantenimiento_id, tm_rut.id])
                 AND md.realizado IS NOT FALSE AND av.kilometraje > 0
               ORDER BY m.fecha_inicio DESC, av.id DESC LIMIT 1) base
        CROSS JOIN LATERAL (SELECT k.km FROM v_vehiculo_km k WHERE k.activo_id = v.id) lectura
        WHERE r.activo
          AND (lectura.km - base.km) >= r.cada_km * $1::numeric
          AND NOT EXISTS (
                SELECT 1 FROM actividad_vehicular av
                  JOIN actividad_mantenimiento m ON m.actividad_id = av.id AND m.fecha_fin IS NULL
                  JOIN mantenimiento_detalle md ON md.mantenimiento_id = av.id
                 WHERE av.activo_id = v.id AND av.estado = 'EN_CURSO' AND md.tipo_mantenimiento_id = r.tipo_mantenimiento_id)
        ORDER BY (r.cada_km - (lectura.km - base.km)), v.placa, tm.nombre`,
      [fraccion],
    );
    return r.rows;
  }

  async obtenerVehiculo(id: number) {
    const r = await this.db.query('SELECT * FROM v_vehiculos_control WHERE id = $1', [id]);
    return r.rows[0] || null;
  }

  async listarActividades(f: {
    activo_id?: number;
    tipo?: string;
    estado?: string;
    limite?: number;
    desde?: string;
    hasta?: string;
  }) {
    const limite =
      Number.isFinite(f.limite) && (f.limite as number) > 0 ? Math.min(Math.floor(f.limite as number), 5000) : 300;
    const r = await this.db.query(
      `SELECT * FROM v_actividades_vehiculares
        WHERE ($1::BIGINT IS NULL OR activo_id = $1)
          AND ($2::TEXT IS NULL OR tipo::TEXT = $2)
          AND ($3::TEXT IS NULL OR estado::TEXT = $3)
          AND ($5::TEXT IS NULL OR fecha_inicio >= $5)
          AND ($6::TEXT IS NULL OR fecha_inicio <= $6)
        ORDER BY created_at DESC LIMIT $4`,
      [f.activo_id ?? null, f.tipo ?? null, f.estado ?? null, limite, f.desde ?? null, f.hasta ?? null],
    );
    return r.rows;
  }

  async obtenerActividad(id: number) {
    const base = (await this.db.query('SELECT * FROM v_actividades_vehiculares WHERE id = $1', [id])).rows[0];
    if (!base) return null;

    const [fotos, extra] = await Promise.all([
      this.db.query('SELECT id, url FROM actividad_foto WHERE actividad_id = $1 ORDER BY id', [id]),
      this.detalleDelTipo(base.tipo, id),
    ]);
    return { ...base, fotos: fotos.rows, ...extra };
  }

  private async detalleDelTipo(tipo: TipoActividad, id: number) {
    if (tipo === 'PRESTAMO') {
      const r = await this.db.query(
        'SELECT km_devolucion, observaciones_devolucion FROM actividad_prestamo WHERE actividad_id = $1',
        [id],
      );
      return {
        km_devolucion: r.rows[0]?.km_devolucion ?? null,
        observaciones_devolucion: r.rows[0]?.observaciones_devolucion ?? null,
      };
    }
    if (tipo === 'REVISION') {
      const r = await this.db.query(
        `SELECT a.id AS accesorio_id, a.nombre, ra.tiene
           FROM revision_accesorio ra JOIN accesorio a ON a.id = ra.accesorio_id
          WHERE ra.revision_id = $1 ORDER BY a.nombre`,
        [id],
      );
      const rev = await this.db.query(
        'SELECT detalle AS detalle_revision FROM actividad_revision WHERE actividad_id = $1',
        [id],
      );
      return { accesorios: r.rows, detalle_revision: rev.rows[0]?.detalle_revision ?? null };
    }
    if (tipo === 'ENTREGA') {
      const [e, acc] = await Promise.all([
        this.db.query(
          `SELECT receptor_nombre, receptor_ci, receptor_cargo, receptor_zona,
                  veh_placa, veh_modelo, veh_tipo, veh_anho, veh_chasis, capacidad_carga_kg,
                  cond_funcionamiento, cond_sin_danos, cond_fotos, observaciones,
                  formato_codigo, formato_revision, firmante_nombre, firmante_cargo, origen, acta_firmada_url,
                  (SELECT b.actividad_id FROM actividad_baja b WHERE b.entrega_id = e.actividad_id) AS baja_id
             FROM actividad_entrega e WHERE actividad_id = $1`,
          [id],
        ),
        this.db.query(
          `SELECT a.id AS accesorio_id, a.nombre, ea.tiene
             FROM entrega_accesorio ea JOIN accesorio a ON a.id = ea.accesorio_id
            WHERE ea.entrega_id = $1 ORDER BY a.orden_acta NULLS LAST, a.nombre`,
          [id],
        ),
      ]);
      return { ...(e.rows[0] || {}), accesorios: acc.rows };
    }
    if (tipo === 'BAJA') {
      const [b, acc] = await Promise.all([
        this.db.query(
          `SELECT b.entrega_id, b.observaciones, e.receptor_nombre, e.receptor_ci, e.fecha::TEXT AS entrega_fecha
             FROM actividad_baja b JOIN actividad_entrega e ON e.actividad_id = b.entrega_id
            WHERE b.actividad_id = $1`,
          [id],
        ),
        this.db.query(
          `SELECT a.id AS accesorio_id, a.nombre, ba.tiene
             FROM baja_accesorio ba JOIN accesorio a ON a.id = ba.accesorio_id
            WHERE ba.baja_id = $1 ORDER BY a.orden_acta NULLS LAST, a.nombre`,
          [id],
        ),
      ]);
      return { ...(b.rows[0] || {}), accesorios: acc.rows };
    }
    if (tipo === 'MANTENIMIENTO') {
      const [m, d] = await Promise.all([
        this.db.query(
          `SELECT m.observacion, m.taller_id, t.direccion AS taller_direccion, m.validacion, m.factura_url, m.detalle_url, m.factura_monto,
                  m.validacion_nota, m.validado_at, u.nombre AS validado_por_nombre
             FROM actividad_mantenimiento m
             JOIN taller t ON t.id = m.taller_id
             LEFT JOIN usuario u ON u.id = m.validado_por
            WHERE m.actividad_id = $1`,
          [id],
        ),
        this.db.query(
          `SELECT d.id, d.tipo_mantenimiento_id, tm.nombre, d.nota, d.realizado, d.es_extra AS extra
             FROM mantenimiento_detalle d JOIN tipo_mantenimiento tm ON tm.id = d.tipo_mantenimiento_id
            WHERE d.mantenimiento_id = $1 ORDER BY d.id`,
          [id],
        ),
      ]);
      return { ...(m.rows[0] || {}), detalles: d.rows };
    }
    if (tipo === 'SINIESTRO') {
      const [s, t] = await Promise.all([
        this.db.query(
          `SELECT conductor_es_comercial, conductor_nombre, conductor_licencia, licencia_foto_url,
                  danio_tercero, danio_tipo, danio_descripcion
             FROM actividad_siniestro WHERE actividad_id = $1`,
          [id],
        ),
        this.db.query(
          `SELECT id, tipo, conductor_nombre, licencia, placa FROM siniestro_tercero WHERE siniestro_id = $1 ORDER BY id`,
          [id],
        ),
      ]);
      return { ...(s.rows[0] || {}), terceros: t.rows };
    }
    return {};
  }

  async nombreDePersonal(personalId: number): Promise<string> {
    const r = await this.db.query('SELECT nombre FROM v_personal WHERE id = $1', [personalId]);
    return r.rows[0]?.nombre ?? '';
  }

  async personal(id: number) {
    const r = await this.db.query(
      'SELECT id, nombre, cargo, departamento, ci, zona, estado FROM v_personal WHERE id = $1',
      [id],
    );
    return r.rows[0] || null;
  }

  async personaAsignada(activoId: number): Promise<number | null> {
    const r = await this.db.query('SELECT asignado_personal_id FROM v_vehiculos_control WHERE id = $1', [activoId]);
    return r.rows[0]?.asignado_personal_id ?? null;
  }

  async entregaVigente(activoId: number) {
    const r = await this.db.query(
      `SELECT av.id, av.personal_id, e.receptor_nombre, e.fecha::TEXT AS fecha
         FROM actividad_vehicular av JOIN actividad_entrega e ON e.actividad_id = av.id
        WHERE av.activo_id = $1 AND av.estado = 'EN_CURSO' AND e.fecha_fin IS NULL
        ORDER BY av.id DESC LIMIT 1`,
      [activoId],
    );
    return r.rows[0] || null;
  }

  async accesoriosActa(): Promise<{ id: number; nombre: string }[]> {
    const r = await this.db.query(
      `SELECT id, nombre FROM accesorio WHERE en_acta AND estado = 'ACTIVO' ORDER BY orden_acta, nombre`,
    );
    return r.rows;
  }

  async bajaDeEntrega(entregaId: number): Promise<number | null> {
    const r = await this.db.query('SELECT actividad_id FROM actividad_baja WHERE entrega_id = $1', [entregaId]);
    return r.rows[0]?.actividad_id ?? null;
  }

  async opciones() {
    const [accesorios, tipos, talleres, personal] = await Promise.all([
      this.db.query(
        `SELECT id, nombre, tipo_vehiculo, detalle, en_acta, orden_acta FROM accesorio WHERE estado = 'ACTIVO' ORDER BY orden_acta NULLS LAST, nombre`,
      ),
      this.db.query(`SELECT id, nombre, detalle FROM tipo_mantenimiento WHERE estado = 'ACTIVO' ORDER BY nombre`),
      this.db.query(`SELECT id, nombre, direccion FROM taller WHERE estado = 'ACTIVO' ORDER BY nombre`),
      this.db.query(
        `SELECT p.id, p.nombre, p.cargo, p.departamento, p.ci, p.zona,
                v.id AS vehiculo_asignado_id, v.placa AS vehiculo_asignado
           FROM v_personal p
           LEFT JOIN v_vehiculos_control v ON v.asignado_personal_id = p.id
          WHERE p.estado = 'ACTIVO' AND p.tipo <> 'FAMILIA' ORDER BY p.nombre`,
      ),
    ]);
    return {
      accesorios: accesorios.rows,
      tipos_mantenimiento: tipos.rows,
      talleres: talleres.rows,
      personal: personal.rows,
    };
  }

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

  private async crearBase(
    c: PoolClient,
    tipo: TipoActividad,
    d: ActividadBaseDto,
    usuarioId?: number,
  ): Promise<number> {
    const r = await c.query(
      `INSERT INTO actividad_vehicular (tipo, activo_id, personal_id, kilometraje, motivo, usuario_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [tipo, d.activo_id, d.personal_id ?? null, d.kilometraje, d.motivo?.trim() || null, usuarioId ?? null],
    );
    const id = r.rows[0].id;
    for (const url of d.fotos || []) {
      await c.query('INSERT INTO actividad_foto (actividad_id, url) VALUES ($1, $2)', [id, url]);
    }
    return Number(id);
  }

  /** El estado del activo sigue a la asignación: con acta vigente queda ASIGNADO; al darla de baja vuelve a DISPONIBLE */
  private async sincronizarEstadoActivo(c: PoolClient, activoId: number): Promise<void> {
    const vigente = await c.query(
      `SELECT 1 FROM actividad_vehicular av JOIN actividad_entrega e ON e.actividad_id = av.id
        WHERE av.activo_id = $1 AND av.estado = 'EN_CURSO' AND e.fecha_fin IS NULL LIMIT 1`,
      [activoId],
    );
    if (vigente.rows.length) {
      await c.query(
        `UPDATE activo SET estado = 'ASIGNADO'
          WHERE id = $1 AND estado::text NOT IN ('ASIGNADO', 'VENDIDO', 'DONADO', 'DANADO', 'EXTRAVIADO', 'TRANSFERIR', 'DESUSO')`,
        [activoId],
      );
    } else {
      await c.query(`UPDATE activo SET estado = 'DISPONIBLE' WHERE id = $1 AND estado = 'ASIGNADO'`, [activoId]);
    }
  }

  private async auditar(c: PoolClient, id: number, accion: string, datos: unknown, usuarioId?: number, ip?: string) {
    await this.auditoria.registrar(c, {
      usuario_id: usuarioId,
      accion,
      tabla_afectada: 'actividad_vehicular',
      registro_id: id,
      datos_nuevos: datos,
      ip_usuario: ip,
    });
  }

  crearPrestamo(d: CrearPrestamoDto, usuarioId?: number, ip?: string) {
    return this.transaccion(async (c) => {
      const id = await this.crearBase(c, 'PRESTAMO', d, usuarioId);
      await c.query(
        `INSERT INTO actividad_prestamo (actividad_id, fecha_inicio, hora_inicio, fecha_fin, hora_fin)
         VALUES ($1, $2, $3, $4, $5)`,
        [id, d.fecha_inicio, d.hora_inicio, d.fecha_fin ?? null, d.hora_fin ?? null],
      );
      await this.auditar(c, id, 'INSERT', { tipo: 'PRESTAMO', ...d }, usuarioId, ip);
      return id;
    });
  }

  crearRevision(d: CrearRevisionDto, usuarioId?: number, ip?: string) {
    return this.transaccion(async (c) => {
      const id = await this.crearBase(c, 'REVISION', d, usuarioId);
      await c.query('INSERT INTO actividad_revision (actividad_id, fecha, detalle) VALUES ($1, $2, $3)', [
        id,
        d.fecha,
        d.detalle?.trim() || null,
      ]);
      for (const a of d.accesorios || []) {
        await c.query('INSERT INTO revision_accesorio (revision_id, accesorio_id, tiene) VALUES ($1, $2, $3)', [
          id,
          a.accesorio_id,
          a.tiene,
        ]);
      }
      await this.auditar(c, id, 'INSERT', { tipo: 'REVISION', ...d }, usuarioId, ip);
      return id;
    });
  }

  crearIncidencia(d: DatosIncidencia, usuarioId?: number, ip?: string) {
    return this.transaccion(async (c) => {
      const id = await this.crearBase(c, 'INCIDENCIA', d, usuarioId);
      await c.query(
        `INSERT INTO actividad_incidencia (actividad_id, fecha, hora)
         VALUES ($1, COALESCE($2::DATE, (NOW() AT TIME ZONE 'America/La_Paz')::DATE), COALESCE($3::TIME, (NOW() AT TIME ZONE 'America/La_Paz')::TIME))`,
        [id, d.fecha ?? null, d.hora ?? null],
      );
      await c.query(`UPDATE actividad_vehicular SET estado = 'FINALIZADA' WHERE id = $1`, [id]);
      await this.auditar(c, id, 'INSERT', { tipo: 'INCIDENCIA', ...d }, usuarioId, ip);
      return id;
    });
  }

  crearSiniestro(d: CrearSiniestroDto, usuarioId?: number, ip?: string) {
    return this.transaccion(async (c) => {
      const id = await this.crearBase(c, 'SINIESTRO', d, usuarioId);
      await c.query(
        `INSERT INTO actividad_siniestro
           (actividad_id, fecha, hora, lugar, conductor_es_comercial, conductor_nombre, conductor_licencia, licencia_foto_url,
            danio_tercero, danio_tipo, danio_descripcion)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          id,
          d.fecha,
          d.hora,
          d.lugar.trim(),
          d.conductor_es_comercial,
          d.conductor_nombre!.trim(),
          d.conductor_licencia.trim(),
          d.licencia_foto_url ?? null,
          d.danio_tercero,
          d.danio_tipo ?? null,
          d.danio_descripcion?.trim() || null,
        ],
      );
      for (const t of d.terceros || []) {
        await c.query(
          'INSERT INTO siniestro_tercero (siniestro_id, tipo, conductor_nombre, licencia, placa) VALUES ($1, $2, $3, $4, $5)',
          [id, t.tipo, t.conductor_nombre.trim(), t.licencia.trim(), t.placa.trim().toUpperCase()],
        );
      }
      await this.auditar(c, id, 'INSERT', { tipo: 'SINIESTRO', ...d }, usuarioId, ip);
      return id;
    });
  }

  crearMantenimiento(d: CrearMantenimientoDto, usuarioId?: number, ip?: string) {
    return this.transaccion(async (c) => {
      const id = await this.crearBase(c, 'MANTENIMIENTO', d, usuarioId);
      await c.query(
        `INSERT INTO actividad_mantenimiento (actividad_id, fecha_inicio, hora_inicio, fecha_fin, hora_fin, observacion, taller_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          id,
          d.fecha_inicio,
          d.hora_inicio,
          d.fecha_fin ?? null,
          d.hora_fin ?? null,
          d.observacion?.trim() || null,
          d.taller_id,
        ],
      );
      for (const x of d.detalles || []) {
        await c.query(
          'INSERT INTO mantenimiento_detalle (mantenimiento_id, tipo_mantenimiento_id, nota) VALUES ($1, $2, $3)',
          [id, x.tipo_mantenimiento_id, x.nota?.trim() || null],
        );
      }
      await this.auditar(c, id, 'INSERT', { tipo: 'MANTENIMIENTO', ...d }, usuarioId, ip);
      return id;
    });
  }

  crearEntrega(d: CrearEntregaDto, vehiculo: Fila, usuarioId?: number, ip?: string) {
    return this.transaccion(async (c) => {
      const id = await this.crearBase(c, 'ENTREGA', { ...d, motivo: 'Entrega de vehículo' }, usuarioId);
      const per = (await c.query('SELECT nombre FROM v_personal WHERE id = $1', [d.personal_id])).rows[0];
      await c.query(
        `UPDATE personal SET ci = $2, zona = $4,
                cargo_id = fn_cargo_id((SELECT departamento FROM v_personal WHERE id = $1), $3)
          WHERE id = $1 AND (ci IS DISTINCT FROM $2 OR zona IS DISTINCT FROM $4
                OR cargo_id IS DISTINCT FROM fn_cargo_id((SELECT departamento FROM v_personal WHERE id = $1), $3))`,
        [d.personal_id, d.ci.trim(), d.cargo.trim(), d.zona.trim()],
      );
      const chasis =
        (await c.query('SELECT chasis FROM motorizados WHERE activo_id = $1', [d.activo_id])).rows[0]?.chasis ?? null;
      await c.query(
        `INSERT INTO actividad_entrega
           (actividad_id, fecha, hora, receptor_nombre, receptor_ci, receptor_cargo, receptor_zona,
            veh_placa, veh_modelo, veh_tipo, veh_anho, veh_chasis, capacidad_carga_kg,
            cond_funcionamiento, cond_sin_danos, cond_fotos, observaciones)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`,
        [
          id,
          d.fecha,
          d.hora,
          per.nombre,
          d.ci.trim(),
          d.cargo.trim(),
          d.zona.trim(),
          vehiculo.placa,
          vehiculo.modelo ?? null,
          vehiculo.tipo_vehiculo ?? null,
          vehiculo.anho ?? null,
          chasis,
          d.capacidad_carga_kg,
          d.cond_funcionamiento,
          d.cond_sin_danos,
          (d.fotos || []).length > 0,
          d.observaciones?.trim() || null,
        ],
      );
      for (const a of d.accesorios || []) {
        await c.query('INSERT INTO entrega_accesorio (entrega_id, accesorio_id, tiene) VALUES ($1, $2, $3)', [
          id,
          a.accesorio_id,
          a.tiene,
        ]);
      }
      await this.sincronizarEstadoActivo(c, Number(d.activo_id));
      await this.auditar(c, id, 'ENTREGA', { tipo: 'ENTREGA', ...d, fotos: (d.fotos || []).length }, usuarioId, ip);
      return id;
    });
  }

  crearBaja(d: CrearBajaDto, entregaId: number, personalId: number, usuarioId?: number, ip?: string) {
    return this.transaccion(async (c) => {
      const id = await this.crearBase(c, 'BAJA', { ...d, personal_id: personalId }, usuarioId);
      await c.query(
        `INSERT INTO actividad_baja (actividad_id, entrega_id, fecha, hora, observaciones) VALUES ($1, $2, $3, $4, $5)`,
        [id, entregaId, d.fecha, d.hora, d.observaciones?.trim() || null],
      );
      for (const a of d.accesorios || []) {
        await c.query('INSERT INTO baja_accesorio (baja_id, accesorio_id, tiene) VALUES ($1, $2, $3)', [
          id,
          a.accesorio_id,
          a.tiene,
        ]);
      }
      await this.sincronizarEstadoActivo(c, Number(d.activo_id));
      await this.auditar(c, id, 'BAJA', { tipo: 'BAJA', ...d, fotos: (d.fotos || []).length }, usuarioId, ip);
      return id;
    });
  }

  cerrar(
    tipo: TipoActividad,
    id: number,
    d: { fecha_fin: string; hora_fin: string; km_devolucion?: number; observaciones?: string },
    usuarioId?: number,
    ip?: string,
  ) {
    return this.transaccion(async (c) => {
      const tabla = { PRESTAMO: 'actividad_prestamo', MANTENIMIENTO: 'actividad_mantenimiento' }[tipo as string];
      if (tipo === 'PRESTAMO') {
        await c.query(
          `UPDATE actividad_prestamo
              SET fecha_fin = $2, hora_fin = $3, km_devolucion = COALESCE($4, km_devolucion), observaciones_devolucion = $5
            WHERE actividad_id = $1`,
          [id, d.fecha_fin, d.hora_fin, d.km_devolucion ?? null, d.observaciones?.trim() || null],
        );
      } else {
        await c.query(`UPDATE ${tabla} SET fecha_fin = $2, hora_fin = $3 WHERE actividad_id = $1`, [
          id,
          d.fecha_fin,
          d.hora_fin,
        ]);
      }
      await this.auditar(c, id, 'CIERRE', { tipo, ...d }, usuarioId, ip);
    });
  }

  validarMantenimiento(id: number, d: ValidarMantenimientoDto, usuarioId?: number, ip?: string) {
    return this.transaccion(async (c) => {
      for (const x of d.detalles || []) {
        await c.query('UPDATE mantenimiento_detalle SET realizado = $3 WHERE id = $2 AND mantenimiento_id = $1', [
          id,
          x.id,
          x.realizado,
        ]);
      }
      for (const x of d.extras || []) {
        await c.query(
          `INSERT INTO mantenimiento_detalle (mantenimiento_id, tipo_mantenimiento_id, nota, realizado, es_extra)
           VALUES ($1, $2, $3, true, true)
           ON CONFLICT (mantenimiento_id, tipo_mantenimiento_id) DO UPDATE SET realizado = true`,
          [id, x.tipo_mantenimiento_id, x.nota?.trim() || null],
        );
      }
      await c.query(
        `UPDATE actividad_mantenimiento
            SET validacion = $2, validacion_nota = $3, factura_url = COALESCE($4, factura_url),
                factura_monto = COALESCE($5, factura_monto), validado_por = $6, validado_at = CURRENT_TIMESTAMP,
                detalle_url = COALESCE($7, detalle_url)
          WHERE actividad_id = $1`,
        [
          id,
          d.resultado,
          d.nota?.trim() || null,
          d.factura_url ?? null,
          d.factura_monto ?? null,
          usuarioId ?? null,
          d.detalle_url ?? null,
        ],
      );
      await this.auditar(
        c,
        id,
        'VALIDACION',
        {
          resultado: d.resultado,
          nota: d.nota,
          factura_monto: d.factura_monto,
          extras: (d.extras || []).map((x) => x.tipo_mantenimiento_id),
        },
        usuarioId,
        ip,
      );
    });
  }

  guardarActaFirmada(id: number, url: string, usuarioId?: number, ip?: string) {
    return this.transaccion(async (c) => {
      await c.query('UPDATE actividad_entrega SET acta_firmada_url = $2 WHERE actividad_id = $1', [id, url]);
      await this.auditar(c, id, 'ACTA_FIRMADA', { url }, usuarioId, ip);
    });
  }

  async anular(id: number, usuarioId?: number, ip?: string) {
    return this.transaccion(async (c) => {
      const r = await c.query(
        `UPDATE actividad_vehicular SET estado = 'ANULADA' WHERE id = $1 RETURNING id, activo_id`,
        [id],
      );
      if (r.rows.length) {
        await this.sincronizarEstadoActivo(c, Number(r.rows[0].activo_id));
        await this.auditar(c, id, 'ANULAR', { estado: 'ANULADA' }, usuarioId, ip);
      }
      return r.rows.length > 0;
    });
  }

  async tipoDe(id: number): Promise<TipoActividad | null> {
    const r = await this.db.query('SELECT tipo FROM actividad_vehicular WHERE id = $1', [id]);
    return r.rows[0]?.tipo ?? null;
  }
}
