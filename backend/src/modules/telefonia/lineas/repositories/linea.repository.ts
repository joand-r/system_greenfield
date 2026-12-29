import type { DatosLinea, EstadoCelularDto } from '../dto/create-linea.dto';
import type { Fila } from '@/database/fila';
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';

@Injectable()
export class LineaRepository {
  constructor(
    private readonly db: DatabaseService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async findAll(paramsFilter: {
    search?: string;
    telefonia_id?: string;
    estado?: string;
    personal_id?: string;
    plan_id?: string;
  }): Promise<Fila[]> {
    let query = `
      WITH lineas_con_slot AS (
        SELECT 
          id,
          ROW_NUMBER() OVER(PARTITION BY activo_id ORDER BY id ASC) as sim_slot
        FROM linea
        WHERE activo_id IS NOT NULL AND estado != 'BAJA'
      )
      SELECT 
        l.*,
        pt.nombre as plan_nombre,
        pt.costo as plan_costo,
        pt.estado as plan_estado,
        t.id as telefonia_id,
        t.nombre as telefonia_nombre,
        p.nombre as personal_nombre,
        p.departamento as personal_departamento,
        p.cargo as personal_cargo,
        a.codigo as celular_codigo,
        a.nombre as celular_nombre,
        cel.modelo as celular_modelo,
        m.nombre as celular_marca,
        cel.imei_1 as celular_imei_1,
        cel.imei_2 as celular_imei_2,
        COALESCE(lcs.sim_slot, 1)::int as sim_slot,
        CASE 
          WHEN l.activo_id IS NULL THEN NULL
          WHEN lcs.sim_slot = 2 AND cel.imei_2 IS NOT NULL AND TRIM(cel.imei_2) != '' THEN cel.imei_2
          ELSE cel.imei_1
        END as celular_imei_asignado,
        cel.memoria as celular_memoria,
        cel.capacidad_disco as celular_capacidad
      FROM linea l
      JOIN plan_telefonia pt ON l.plan_id = pt.id
      JOIN telefonia t ON pt.telefonia_id = t.id
      LEFT JOIN lineas_con_slot lcs ON l.id = lcs.id
      LEFT JOIN v_personal p ON l.personal_id = p.id
      LEFT JOIN activo a ON l.activo_id = a.id
      LEFT JOIN celulares cel ON a.id = cel.activo_id
      LEFT JOIN marca m ON a.marca_id = m.id
      WHERE 1=1
    `;
    const params: unknown[] = [];
    let paramCount = 1;

    if (paramsFilter.search && paramsFilter.search.trim() !== '') {
      query += ` AND (
        l.numero ILIKE $${paramCount} OR 
        a.codigo ILIKE $${paramCount} OR 
        a.nombre ILIKE $${paramCount} OR 
        cel.modelo ILIKE $${paramCount} OR 
        cel.imei_1 ILIKE $${paramCount} OR 
        cel.imei_2 ILIKE $${paramCount} OR 
        p.nombre ILIKE $${paramCount} OR 
        p.departamento ILIKE $${paramCount} OR 
        p.cargo ILIKE $${paramCount} OR
        pt.nombre ILIKE $${paramCount}
      )`;
      params.push(`%${paramsFilter.search.trim()}%`);
      paramCount++;
    }

    if (paramsFilter.telefonia_id) {
      query += ` AND t.id = $${paramCount}`;
      params.push(paramsFilter.telefonia_id);
      paramCount++;
    }

    if (paramsFilter.estado) {
      query += ` AND l.estado = $${paramCount}`;
      params.push(paramsFilter.estado);
      paramCount++;
    }

    if (paramsFilter.personal_id) {
      query += ` AND l.personal_id = $${paramCount}`;
      params.push(paramsFilter.personal_id);
      paramCount++;
    }

    if (paramsFilter.plan_id) {
      query += ` AND l.plan_id = $${paramCount}`;
      params.push(paramsFilter.plan_id);
      paramCount++;
    }

    query += ` ORDER BY l.numero ASC`;

    const result = await this.db.query(query, params);
    return result.rows;
  }

  async findById(id: number): Promise<Fila> {
    const query = `
      WITH lineas_con_slot AS (
        SELECT 
          id,
          ROW_NUMBER() OVER(PARTITION BY activo_id ORDER BY id ASC) as sim_slot
        FROM linea
        WHERE activo_id IS NOT NULL AND estado != 'BAJA'
      )
      SELECT 
        l.*,
        pt.nombre as plan_nombre,
        pt.costo as plan_costo,
        pt.estado as plan_estado,
        t.id as telefonia_id,
        t.nombre as telefonia_nombre,
        p.nombre as personal_nombre,
        p.departamento as personal_departamento,
        p.cargo as personal_cargo,
        a.codigo as celular_codigo,
        a.nombre as celular_nombre,
        cel.modelo as celular_modelo,
        m.nombre as celular_marca,
        cel.imei_1 as celular_imei_1,
        cel.imei_2 as celular_imei_2,
        COALESCE(lcs.sim_slot, 1)::int as sim_slot,
        CASE 
          WHEN l.activo_id IS NULL THEN NULL
          WHEN lcs.sim_slot = 2 AND cel.imei_2 IS NOT NULL AND TRIM(cel.imei_2) != '' THEN cel.imei_2
          ELSE cel.imei_1
        END as celular_imei_asignado,
        cel.memoria as celular_memoria,
        cel.capacidad_disco as celular_capacidad
      FROM linea l
      JOIN plan_telefonia pt ON l.plan_id = pt.id
      JOIN telefonia t ON pt.telefonia_id = t.id
      LEFT JOIN lineas_con_slot lcs ON l.id = lcs.id
      LEFT JOIN v_personal p ON l.personal_id = p.id
      LEFT JOIN activo a ON l.activo_id = a.id
      LEFT JOIN celulares cel ON a.id = cel.activo_id
      LEFT JOIN marca m ON a.marca_id = m.id
      WHERE l.id = $1
    `;
    const result = await this.db.query(query, [id]);
    return result.rows[0] || null;
  }

  async create(dto: DatosLinea, usuarioId?: number, ip?: string): Promise<Fila> {
    const client = await this.db.getPool().connect();
    try {
      const { numero, activo_id, plan_id, personal_id, estado, fecha_asignacion, observaciones } = dto;

      if (!numero || numero.trim() === '') {
        throw new BadRequestException('El número de línea es requerido');
      }
      if (!plan_id) {
        throw new BadRequestException('El plan es requerido');
      }

      await client.query('BEGIN');

      if (activo_id) {
        const celCheck = await client.query(
          `SELECT a.id, a.codigo, a.nombre, cel.modelo, cel.imei_1, cel.imei_2, cel.estado_operativo 
           FROM activo a 
           JOIN celulares cel ON a.id = cel.activo_id 
           WHERE a.id = $1`,
          [activo_id],
        );
        if (celCheck.rows.length === 0) {
          await client.query('ROLLBACK');
          throw new BadRequestException('El equipo celular seleccionado no existe en el inventario');
        }
        const cel = celCheck.rows[0];
        if (cel.estado_operativo === 'BAJA' || cel.estado_operativo === 'DESHABILITADO') {
          await client.query('ROLLBACK');
          throw new BadRequestException(
            `El equipo celular [${cel.codigo}] ${cel.nombre} se encuentra en estado ${cel.estado_operativo} y no puede asignarse a una línea`,
          );
        }

        const tieneDualImei = cel.imei_2 && cel.imei_2.trim() !== '';
        const maxLineas = tieneDualImei ? 2 : 1;

        const lineasAsignadasCheck = await client.query(
          `SELECT id, numero FROM linea WHERE activo_id = $1 AND estado != 'BAJA'`,
          [activo_id],
        );
        if (lineasAsignadasCheck.rows.length >= maxLineas) {
          await client.query('ROLLBACK');
          const numLineasOcupadas = lineasAsignadasCheck.rows.map((l) => `#${l.numero}`).join(', ');
          if (maxLineas === 1) {
            throw new BadRequestException(
              `El equipo celular [${cel.codigo}] ya está asignado a la línea ${numLineasOcupadas} y cuenta con 1 solo IMEI (Single SIM). No puede asignarse a más líneas.`,
            );
          } else {
            throw new BadRequestException(
              `El equipo celular [${cel.codigo}] ya alcanzó su capacidad máxima de 2 líneas asignadas (${numLineasOcupadas}) para sus 2 IMEIs (Dual SIM).`,
            );
          }
        }
      }

      const existsCheck = await client.query('SELECT id FROM linea WHERE numero = $1', [numero.trim()]);
      if (existsCheck.rows.length > 0) {
        await client.query('ROLLBACK');
        throw new BadRequestException('El número de línea ya se encuentra registrado');
      }

      const estadoFinal = estado || (personal_id ? 'ACTIVA' : 'DISPONIBLE');
      const fechaAsignacionFinal = fecha_asignacion || (personal_id ? new Date().toISOString().split('T')[0] : null);

      const result = await client.query(
        `INSERT INTO linea (numero, activo_id, plan_id, personal_id, estado, fecha_asignacion, observaciones)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [
          numero.trim(),
          activo_id ? parseInt(String(activo_id), 10) : null,
          plan_id,
          personal_id || null,
          estadoFinal,
          fechaAsignacionFinal,
          observaciones || null,
        ],
      );
      const nuevaLinea = result.rows[0];

      if (activo_id) {
        await client.query(
          `UPDATE celulares SET estado_operativo = 'ACTIVO' WHERE activo_id = $1 AND estado_operativo NOT IN ('BAJA', 'DESHABILITADO')`,
          [activo_id],
        );
        await client.query(
          `UPDATE activo SET estado = 'ASIGNADO' WHERE id = $1 AND estado NOT IN ('VENDIDO', 'DONADO', 'DANADO', 'EXTRAVIADO', 'TRANSFERIR')`,
          [activo_id],
        );
      }

      await client.query(
        `INSERT INTO historial_linea (linea_id, personal_nuevo_id, plan_nuevo_id, activo_nuevo_id, tipo_evento, motivo, usuario_id)
         VALUES ($1, $2, $3, $4, 'ASIGNACION', $5, $6)`,
        [
          nuevaLinea.id,
          personal_id || null,
          plan_id,
          activo_id ? parseInt(String(activo_id), 10) : null,
          personal_id ? 'Registro y asignación inicial de línea' : 'Registro de línea disponible en stock',
          usuarioId || null,
        ],
      );

      await this.auditoria.registrar(client, {
        tabla_afectada: 'linea',
        registro_id: nuevaLinea.id,
        accion: 'CREAR',
        datos_nuevos: nuevaLinea,
        usuario_id: usuarioId || null,
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return nuevaLinea;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async update(id: number, dto: DatosLinea, usuarioId?: number, ip?: string): Promise<Fila> {
    const client = await this.db.getPool().connect();
    try {
      const { numero, activo_id, personal_id, plan_id, estado, observaciones } = dto;
      await client.query('BEGIN');

      const prevResult = await client.query('SELECT * FROM linea WHERE id = $1', [id]);
      if (prevResult.rows.length === 0) {
        await client.query('ROLLBACK');
        throw new NotFoundException('Línea no encontrada');
      }

      if (numero && numero.trim() !== prevResult.rows[0].numero) {
        const existsCheck = await client.query('SELECT id FROM linea WHERE numero = $1 AND id != $2', [
          numero.trim(),
          id,
        ]);
        if (existsCheck.rows.length > 0) {
          await client.query('ROLLBACK');
          throw new BadRequestException('El número ya pertenece a otra línea');
        }
      }

      const nuevoActivoId =
        activo_id !== undefined
          ? activo_id
            ? parseInt(String(activo_id), 10)
            : null
          : prevResult.rows[0].activo_id
            ? parseInt(prevResult.rows[0].activo_id, 10)
            : null;
      const anteriorActivoId = prevResult.rows[0].activo_id ? parseInt(prevResult.rows[0].activo_id, 10) : null;

      let nuevoPersonalId =
        personal_id !== undefined
          ? personal_id
            ? parseInt(String(personal_id), 10)
            : null
          : prevResult.rows[0].personal_id
            ? parseInt(prevResult.rows[0].personal_id, 10)
            : null;
      const anteriorPersonalId = prevResult.rows[0].personal_id ? parseInt(prevResult.rows[0].personal_id, 10) : null;

      const nuevoPlanId =
        plan_id !== undefined
          ? plan_id
            ? parseInt(String(plan_id), 10)
            : prevResult.rows[0].plan_id
          : prevResult.rows[0].plan_id;

      let nuevoEstado = estado || prevResult.rows[0].estado;
      if (!estado) {
        if (nuevoPersonalId === null) {
          nuevoEstado = 'DISPONIBLE';
        } else if (prevResult.rows[0].estado === 'DISPONIBLE') {
          nuevoEstado = 'ACTIVA';
        }
      }

      if (nuevoEstado === 'DISPONIBLE' && (personal_id === '' || personal_id === null || personal_id === undefined)) {
        nuevoPersonalId = null;
      }

      if (nuevoActivoId && Number(nuevoActivoId) !== Number(anteriorActivoId)) {
        const celCheck = await client.query(
          `SELECT a.id, a.codigo, a.nombre, cel.modelo, cel.imei_1, cel.imei_2, cel.estado_operativo 
           FROM activo a 
           JOIN celulares cel ON a.id = cel.activo_id 
           WHERE a.id = $1`,
          [nuevoActivoId],
        );
        if (celCheck.rows.length === 0) {
          await client.query('ROLLBACK');
          throw new BadRequestException('El equipo celular seleccionado no existe en el inventario');
        }
        const cel = celCheck.rows[0];
        if (cel.estado_operativo === 'BAJA' || cel.estado_operativo === 'DESHABILITADO') {
          await client.query('ROLLBACK');
          throw new BadRequestException(
            `El equipo celular [${cel.codigo}] ${cel.nombre} se encuentra en estado ${cel.estado_operativo} y no puede asignarse a una línea`,
          );
        }

        const tieneDualImei = cel.imei_2 && cel.imei_2.trim() !== '';
        const maxLineas = tieneDualImei ? 2 : 1;

        const lineasAsignadasCheck = await client.query(
          `SELECT id, numero FROM linea WHERE activo_id = $1 AND estado != 'BAJA' AND id != $2`,
          [nuevoActivoId, id],
        );
        if (lineasAsignadasCheck.rows.length >= maxLineas) {
          await client.query('ROLLBACK');
          const numLineasOcupadas = lineasAsignadasCheck.rows.map((l) => `#${l.numero}`).join(', ');
          if (maxLineas === 1) {
            throw new BadRequestException(
              `El equipo celular [${cel.codigo}] ya está asignado a la línea ${numLineasOcupadas} y cuenta con 1 solo IMEI (Single SIM). No puede asignarse a más líneas.`,
            );
          } else {
            throw new BadRequestException(
              `El equipo celular [${cel.codigo}] ya alcanzó su capacidad máxima de 2 líneas asignadas (${numLineasOcupadas}) para sus 2 IMEIs (Dual SIM).`,
            );
          }
        }
      }

      const result = await client.query(
        `UPDATE linea 
         SET numero = COALESCE($1::varchar, numero),
             activo_id = $2::bigint,
             personal_id = $3::bigint,
             plan_id = COALESCE($4::bigint, plan_id),
             estado = $5::varchar,
             fecha_asignacion = CASE 
               WHEN $5::varchar = 'DISPONIBLE' OR $3::bigint IS NULL THEN NULL 
               WHEN $3::bigint IS NOT NULL AND ($3::bigint != COALESCE($6::bigint, 0) OR fecha_asignacion IS NULL) THEN CURRENT_DATE 
               ELSE fecha_asignacion 
             END,
             fecha_baja = CASE 
               WHEN $5::varchar = 'BAJA' AND fecha_baja IS NULL THEN CURRENT_DATE 
               WHEN $5::varchar != 'BAJA' THEN NULL 
               ELSE fecha_baja 
             END,
             observaciones = $7::text,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $8::bigint RETURNING *`,
        [
          numero ? numero.trim() : prevResult.rows[0].numero,
          nuevoActivoId,
          nuevoPersonalId,
          nuevoPlanId,
          nuevoEstado,
          anteriorPersonalId || 0,
          observaciones !== undefined ? observaciones : prevResult.rows[0].observaciones,
          id,
        ],
      );

      const personalCambio =
        personal_id !== undefined && Number(nuevoPersonalId || 0) !== Number(anteriorPersonalId || 0);
      const estadoCambio = nuevoEstado !== prevResult.rows[0].estado;

      if (personalCambio) {
        const tipoEventoPersonal = anteriorPersonalId === null ? 'ASIGNACION' : 'TRANSFERENCIA';
        const motivoPersonal = nuevoPersonalId
          ? anteriorPersonalId
            ? 'Reasignación de colaborador en edición'
            : 'Asignación de colaborador'
          : 'Desasignación de colaborador (línea pasa a DISPONIBLE en stock)';

        await client.query(
          `INSERT INTO historial_linea (linea_id, personal_anterior_id, personal_nuevo_id, plan_anterior_id, plan_nuevo_id, activo_anterior_id, activo_nuevo_id, tipo_evento, motivo, usuario_id)
           VALUES ($1, $2, $3, $4, $4, $5, $6, $7, $8, $9)`,
          [
            id,
            anteriorPersonalId || null,
            nuevoPersonalId || null,
            prevResult.rows[0].plan_id,
            anteriorActivoId || null,
            nuevoActivoId || null,
            tipoEventoPersonal,
            motivoPersonal,
            usuarioId || null,
          ],
        );
      }

      if (estadoCambio && !personalCambio) {
        let tipoEv = 'EDICION';
        if (nuevoEstado === 'ACTIVA' && prevResult.rows[0].estado === 'DISPONIBLE') {
          tipoEv = 'REACTIVACION';
        } else if (nuevoEstado === 'BAJA') {
          tipoEv = 'BAJA';
        }

        await client.query(
          `INSERT INTO historial_linea (linea_id, personal_anterior_id, personal_nuevo_id, plan_anterior_id, plan_nuevo_id, activo_anterior_id, activo_nuevo_id, tipo_evento, motivo, usuario_id)
           VALUES ($1, $2, $3, $4, $4, $5, $6, $7, $8, $9)`,
          [
            id,
            prevResult.rows[0].personal_id || null,
            nuevoPersonalId || null,
            prevResult.rows[0].plan_id,
            anteriorActivoId || null,
            nuevoActivoId || null,
            tipoEv,
            `Cambio de estado de ${prevResult.rows[0].estado} a ${nuevoEstado}`,
            usuarioId || null,
          ],
        );
      }

      if (activo_id !== undefined && Number(nuevoActivoId || 0) !== Number(anteriorActivoId || 0)) {
        if (nuevoActivoId && nuevoEstado === 'ACTIVA') {
          await client.query(
            `UPDATE celulares SET estado_operativo = 'ACTIVO' WHERE activo_id = $1 AND estado_operativo NOT IN ('BAJA', 'DESHABILITADO')`,
            [nuevoActivoId],
          );
          await client.query(
            `UPDATE activo SET estado = 'ASIGNADO' WHERE id = $1 AND estado NOT IN ('VENDIDO', 'DONADO', 'DANADO', 'EXTRAVIADO', 'TRANSFERIR')`,
            [nuevoActivoId],
          );
        }

        if (anteriorActivoId) {
          const otrasLineas = await client.query(
            `SELECT COUNT(*)::int as total FROM linea WHERE activo_id = $1 AND estado != 'BAJA' AND id != $2`,
            [anteriorActivoId, id],
          );
          if (otrasLineas.rows[0].total === 0) {
            await client.query(
              `UPDATE celulares SET estado_operativo = 'DISPONIBLE' WHERE activo_id = $1 AND estado_operativo NOT IN ('BAJA', 'DESHABILITADO')`,
              [anteriorActivoId],
            );
            await client.query(
              `UPDATE activo SET estado = 'DISPONIBLE' WHERE id = $1 AND estado NOT IN ('VENDIDO', 'DONADO', 'DANADO', 'EXTRAVIADO', 'TRANSFERIR')`,
              [anteriorActivoId],
            );
          }
        }

        await client.query(
          `INSERT INTO historial_linea (linea_id, personal_anterior_id, personal_nuevo_id, plan_anterior_id, plan_nuevo_id, activo_anterior_id, activo_nuevo_id, tipo_evento, motivo, usuario_id)
           VALUES ($1, $2, $2, $3, $3, $4, $5, 'CAMBIO_EQUIPO', $6, $7)`,
          [
            id,
            nuevoPersonalId || null,
            prevResult.rows[0].plan_id,
            anteriorActivoId || null,
            nuevoActivoId,
            nuevoActivoId ? 'Cambio de equipo celular asignado' : 'Desvinculación de equipo celular (Solo Chip)',
            usuarioId || null,
          ],
        );
      } else if (nuevoActivoId) {
        if (nuevoEstado === 'BAJA') {
          const otrasLineas = await client.query(
            `SELECT COUNT(*)::int as total FROM linea WHERE activo_id = $1 AND estado != 'BAJA' AND id != $2`,
            [nuevoActivoId, id],
          );
          if (otrasLineas.rows[0].total === 0) {
            await client.query(
              `UPDATE celulares SET estado_operativo = 'DISPONIBLE' WHERE activo_id = $1 AND estado_operativo NOT IN ('BAJA', 'DESHABILITADO')`,
              [nuevoActivoId],
            );
            await client.query(
              `UPDATE activo SET estado = 'DISPONIBLE' WHERE id = $1 AND estado NOT IN ('VENDIDO', 'DONADO', 'DANADO', 'EXTRAVIADO', 'TRANSFERIR')`,
              [nuevoActivoId],
            );
          }
        } else if (nuevoEstado === 'ACTIVA') {
          await client.query(
            `UPDATE celulares SET estado_operativo = 'ACTIVO' WHERE activo_id = $1 AND estado_operativo NOT IN ('BAJA', 'DESHABILITADO')`,
            [nuevoActivoId],
          );
          await client.query(
            `UPDATE activo SET estado = 'ASIGNADO' WHERE id = $1 AND estado NOT IN ('VENDIDO', 'DONADO', 'DANADO', 'EXTRAVIADO', 'TRANSFERIR')`,
            [nuevoActivoId],
          );
        }
      }

      if (plan_id !== undefined && Number(nuevoPlanId) !== Number(prevResult.rows[0].plan_id)) {
        await client.query(
          `INSERT INTO historial_linea (linea_id, personal_anterior_id, personal_nuevo_id, plan_anterior_id, plan_nuevo_id, activo_anterior_id, activo_nuevo_id, tipo_evento, motivo, usuario_id)
           VALUES ($1, $2, $2, $3, $4, $5, $5, 'CAMBIO_PLAN', $6, $7)`,
          [
            id,
            nuevoPersonalId || null,
            prevResult.rows[0].plan_id,
            nuevoPlanId,
            nuevoActivoId || null,
            'Actualización de plan telefónico en edición',
            usuarioId || null,
          ],
        );
      }

      await this.auditoria.registrar(client, {
        tabla_afectada: 'linea',
        registro_id: id,
        accion: 'ACTUALIZAR',
        datos_anteriores: prevResult.rows[0],
        datos_nuevos: result.rows[0],
        usuario_id: usuarioId || null,
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async delete(id: number, usuarioId?: number, ip?: string): Promise<boolean> {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      const prevResult = await client.query('SELECT * FROM linea WHERE id = $1', [id]);
      if (prevResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return false;
      }

      await client.query('DELETE FROM linea WHERE id = $1', [id]);

      await this.auditoria.registrar(client, {
        tabla_afectada: 'linea',
        registro_id: id,
        accion: 'ELIMINAR',
        datos_anteriores: prevResult.rows[0],
        usuario_id: usuarioId || null,
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async transferir(id: number, personalNuevoId: number, motivo?: string, usuarioId?: number, ip?: string) {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      const lineaResult = await client.query('SELECT * FROM linea WHERE id = $1', [id]);
      if (lineaResult.rows.length === 0) {
        await client.query('ROLLBACK');
        throw new NotFoundException('Línea no encontrada');
      }

      const lineaActual = lineaResult.rows[0];
      const personalAnteriorId = lineaActual.personal_id ? parseInt(lineaActual.personal_id, 10) : null;

      if (personalAnteriorId && personalAnteriorId === personalNuevoId) {
        await client.query('ROLLBACK');
        throw new BadRequestException('La línea ya se encuentra asignada a este personal');
      }

      const result = await client.query(
        `UPDATE linea 
         SET personal_id = $1,
             estado = 'ACTIVA',
             fecha_asignacion = CURRENT_DATE,
             fecha_baja = NULL,
             motivo_baja = NULL,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2 RETURNING *`,
        [personalNuevoId, id],
      );

      await client.query(
        `INSERT INTO historial_linea (linea_id, personal_anterior_id, personal_nuevo_id, plan_anterior_id, plan_nuevo_id, activo_anterior_id, activo_nuevo_id, tipo_evento, motivo, usuario_id)
         VALUES ($1, $2, $3, $4, $4, $5, $5, 'TRANSFERENCIA', $6, $7)`,
        [
          id,
          personalAnteriorId || null,
          personalNuevoId,
          lineaActual.plan_id,
          lineaActual.activo_id || null,
          motivo ? motivo.trim() : 'Reasignación de personal',
          usuarioId || null,
        ],
      );

      await this.auditoria.registrar(client, {
        tabla_afectada: 'linea',
        registro_id: id,
        accion: 'TRANSFERENCIA',
        datos_anteriores: lineaActual,
        datos_nuevos: result.rows[0],
        usuario_id: usuarioId || null,
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async cambiarPlan(id: number, planNuevoId: number, motivo?: string, usuarioId?: number, ip?: string) {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      const lineaResult = await client.query('SELECT * FROM linea WHERE id = $1', [id]);
      if (lineaResult.rows.length === 0) {
        await client.query('ROLLBACK');
        throw new NotFoundException('Línea no encontrada');
      }

      const lineaActual = lineaResult.rows[0];
      const planAnteriorId = lineaActual.plan_id ? parseInt(lineaActual.plan_id, 10) : null;

      if (planAnteriorId && planAnteriorId === planNuevoId) {
        await client.query('ROLLBACK');
        throw new BadRequestException('La línea ya cuenta con este plan');
      }

      const result = await client.query(
        `UPDATE linea 
         SET plan_id = $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2 RETURNING *`,
        [planNuevoId, id],
      );

      await client.query(
        `INSERT INTO historial_linea (linea_id, personal_anterior_id, personal_nuevo_id, plan_anterior_id, plan_nuevo_id, activo_anterior_id, activo_nuevo_id, tipo_evento, motivo, usuario_id)
         VALUES ($1, $2, $2, $3, $4, $5, $5, 'CAMBIO_PLAN', $6, $7)`,
        [
          id,
          lineaActual.personal_id || null,
          planAnteriorId,
          planNuevoId,
          lineaActual.activo_id || null,
          motivo ? motivo.trim() : 'Actualización de plan telefónico',
          usuarioId || null,
        ],
      );

      await this.auditoria.registrar(client, {
        tabla_afectada: 'linea',
        registro_id: id,
        accion: 'CAMBIO_PLAN',
        datos_anteriores: lineaActual,
        datos_nuevos: result.rows[0],
        usuario_id: usuarioId || null,
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async cambiarEquipo(id: number, activoNuevoId?: number | null, motivo?: string, usuarioId?: number, ip?: string) {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      const lineaResult = await client.query('SELECT * FROM linea WHERE id = $1', [id]);
      if (lineaResult.rows.length === 0) {
        await client.query('ROLLBACK');
        throw new NotFoundException('Línea no encontrada');
      }

      const lineaActual = lineaResult.rows[0];
      const anteriorActivoId = lineaActual.activo_id ? parseInt(lineaActual.activo_id, 10) : null;
      const nuevoActivoId = activoNuevoId ? parseInt(String(activoNuevoId), 10) : null;

      if (anteriorActivoId && nuevoActivoId && anteriorActivoId === nuevoActivoId) {
        await client.query('ROLLBACK');
        throw new BadRequestException('La línea ya cuenta con este equipo celular asignado');
      }

      if (!anteriorActivoId && !nuevoActivoId) {
        await client.query('ROLLBACK');
        throw new BadRequestException('La línea ya se encuentra sin equipo celular vinculado');
      }

      if (nuevoActivoId) {
        const celCheck = await client.query(
          `SELECT a.id, a.codigo, a.nombre, cel.modelo, cel.imei_1, cel.imei_2, cel.estado_operativo 
           FROM activo a 
           JOIN celulares cel ON a.id = cel.activo_id 
           WHERE a.id = $1`,
          [nuevoActivoId],
        );
        if (celCheck.rows.length === 0) {
          await client.query('ROLLBACK');
          throw new BadRequestException('El equipo celular seleccionado no existe en el inventario');
        }
        const cel = celCheck.rows[0];
        if (cel.estado_operativo === 'BAJA' || cel.estado_operativo === 'DESHABILITADO') {
          await client.query('ROLLBACK');
          throw new BadRequestException(
            `El equipo celular [${cel.codigo}] ${cel.nombre} se encuentra en estado ${cel.estado_operativo} y no puede asignarse a una línea`,
          );
        }

        const tieneDualImei = cel.imei_2 && cel.imei_2.trim() !== '';
        const maxLineas = tieneDualImei ? 2 : 1;

        const lineasAsignadasCheck = await client.query(
          `SELECT id, numero FROM linea WHERE activo_id = $1 AND estado != 'BAJA' AND id != $2`,
          [nuevoActivoId, id],
        );
        if (lineasAsignadasCheck.rows.length >= maxLineas) {
          await client.query('ROLLBACK');
          const numLineasOcupadas = lineasAsignadasCheck.rows.map((l) => `#${l.numero}`).join(', ');
          if (maxLineas === 1) {
            throw new BadRequestException(
              `El equipo celular [${cel.codigo}] ya está asignado a la línea ${numLineasOcupadas} y cuenta con 1 solo IMEI (Single SIM). No puede asignarse a más líneas.`,
            );
          } else {
            throw new BadRequestException(
              `El equipo celular [${cel.codigo}] ya alcanzó su capacidad máxima de 2 líneas asignadas (${numLineasOcupadas}) para sus 2 IMEIs (Dual SIM).`,
            );
          }
        }
      }

      const result = await client.query(
        `UPDATE linea 
         SET activo_id = $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2 RETURNING *`,
        [nuevoActivoId, id],
      );

      if (nuevoActivoId) {
        await client.query(
          `UPDATE celulares SET estado_operativo = 'ACTIVO' WHERE activo_id = $1 AND estado_operativo NOT IN ('BAJA', 'DESHABILITADO')`,
          [nuevoActivoId],
        );
        await client.query(
          `UPDATE activo SET estado = 'ASIGNADO' WHERE id = $1 AND estado NOT IN ('VENDIDO', 'DONADO', 'DANADO', 'EXTRAVIADO', 'TRANSFERIR')`,
          [nuevoActivoId],
        );
      }

      if (anteriorActivoId) {
        const otrasLineas = await client.query(
          `SELECT COUNT(*)::int as total FROM linea WHERE activo_id = $1 AND estado != 'BAJA' AND id != $2`,
          [anteriorActivoId, id],
        );
        if (otrasLineas.rows[0].total === 0) {
          await client.query(
            `UPDATE celulares SET estado_operativo = 'DISPONIBLE' WHERE activo_id = $1 AND estado_operativo NOT IN ('BAJA', 'DESHABILITADO')`,
            [anteriorActivoId],
          );
          await client.query(
            `UPDATE activo SET estado = 'DISPONIBLE' WHERE id = $1 AND estado NOT IN ('VENDIDO', 'DONADO', 'DANADO', 'EXTRAVIADO', 'TRANSFERIR')`,
            [anteriorActivoId],
          );
        }
      }

      await client.query(
        `INSERT INTO historial_linea (linea_id, personal_anterior_id, personal_nuevo_id, plan_anterior_id, plan_nuevo_id, activo_anterior_id, activo_nuevo_id, tipo_evento, motivo, usuario_id)
         VALUES ($1, $2, $2, $3, $3, $4, $5, 'CAMBIO_EQUIPO', $6, $7)`,
        [
          id,
          lineaActual.personal_id || null,
          lineaActual.plan_id,
          anteriorActivoId || null,
          nuevoActivoId,
          motivo ? motivo.trim() : 'Reemplazo o cambio de equipo celular',
          usuarioId || null,
        ],
      );

      await this.auditoria.registrar(client, {
        tabla_afectada: 'linea',
        registro_id: id,
        accion: 'CAMBIO_EQUIPO',
        datos_anteriores: lineaActual,
        datos_nuevos: result.rows[0],
        usuario_id: usuarioId || null,
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async darDeBaja(id: number, motivoBaja: string, fechaBaja?: string, usuarioId?: number, ip?: string) {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      const lineaResult = await client.query('SELECT * FROM linea WHERE id = $1', [id]);
      if (lineaResult.rows.length === 0) {
        await client.query('ROLLBACK');
        throw new NotFoundException('Línea no encontrada');
      }

      const lineaActual = lineaResult.rows[0];
      const fechaBajaFinal = fechaBaja || new Date().toISOString().split('T')[0];

      const result = await client.query(
        `UPDATE linea 
         SET estado = 'BAJA',
             fecha_baja = $1,
             motivo_baja = $2,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3 RETURNING *`,
        [fechaBajaFinal, motivoBaja.trim(), id],
      );

      if (lineaActual.activo_id) {
        const otrasLineas = await client.query(
          `SELECT COUNT(*)::int as total FROM linea WHERE activo_id = $1 AND estado != 'BAJA' AND id != $2`,
          [lineaActual.activo_id, id],
        );
        if (otrasLineas.rows[0].total === 0) {
          await client.query(
            `UPDATE celulares SET estado_operativo = 'DISPONIBLE' WHERE activo_id = $1 AND estado_operativo NOT IN ('BAJA', 'DESHABILITADO')`,
            [lineaActual.activo_id],
          );
          await client.query(
            `UPDATE activo SET estado = 'DISPONIBLE' WHERE id = $1 AND estado NOT IN ('VENDIDO', 'DONADO', 'DANADO', 'EXTRAVIADO', 'TRANSFERIR')`,
            [lineaActual.activo_id],
          );
        }
      }

      await client.query(
        `INSERT INTO historial_linea (linea_id, personal_anterior_id, plan_anterior_id, activo_anterior_id, tipo_evento, motivo, usuario_id)
         VALUES ($1, $2, $3, $4, 'BAJA', $5, $6)`,
        [
          id,
          lineaActual.personal_id || null,
          lineaActual.plan_id,
          lineaActual.activo_id || null,
          motivoBaja.trim(),
          usuarioId || null,
        ],
      );

      await this.auditoria.registrar(client, {
        tabla_afectada: 'linea',
        registro_id: id,
        accion: 'BAJA',
        datos_anteriores: lineaActual,
        datos_nuevos: result.rows[0],
        usuario_id: usuarioId || null,
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async getCelularesLineas(filters: {
    search?: string;
    estado_operativo?: string;
    marca_id?: string;
    lugar_id?: string;
    telefonia_id?: string;
    disponibles_para_linea?: string;
  }) {
    let query = `
      SELECT 
        a.id,
        a.codigo,
        a.nombre,
        a.serie,
        a.estado as activo_estado,
        a.clasificacion,
        a.imagen,
        a.descripcion,
        a.fecha_adquisicion AS fecha_adquision,
        a.costo_adquisicion AS costo_adquision,
        a.lugar_id,
        l.nombre as lugar_nombre,
        a.marca_id,
        m.nombre as marca_nombre,
        prov.id as proveedor_id,
        prov.nombre as proveedor_nombre,
        cel.modelo,
        cel.procesador,
        cel.memoria,
        cel.capacidad_disco,
        cel.imei_1,
        cel.imei_2,
        COALESCE(cel.estado_operativo, 'DISPONIBLE') as estado_operativo,
        cel.fecha_baja,
        cel.motivo_baja,
        cel.accesorios,
        (CASE WHEN cel.imei_2 IS NOT NULL AND TRIM(cel.imei_2) != '' THEN 2 ELSE 1 END)::int as max_lineas,
        COUNT(lin.id)::int as total_lineas_asignadas,
        (
          COUNT(lin.id) < (CASE WHEN cel.imei_2 IS NOT NULL AND TRIM(cel.imei_2) != '' THEN 2 ELSE 1 END)
          AND COALESCE(cel.estado_operativo, 'DISPONIBLE') NOT IN ('BAJA', 'DESHABILITADO')
        ) as disponible_para_linea,
        COALESCE(
          json_agg(
            json_build_object(
              'id', lin.id,
              'numero', lin.numero,
              'estado', lin.estado,
              'plan_nombre', pt.nombre,
              'telefonia_nombre', t.nombre,
              'personal_id', p.id,
              'personal_nombre', p.nombre,
              'personal_cargo', p.cargo,
              'personal_departamento', p.departamento
            )
          ) FILTER (WHERE lin.id IS NOT NULL),
          '[]'::json
        ) as lineas_asignadas,
        (ARRAY_AGG(lin.id) FILTER (WHERE lin.id IS NOT NULL))[1] as linea_id,
        (ARRAY_AGG(lin.numero) FILTER (WHERE lin.id IS NOT NULL))[1] as linea_numero,
        (ARRAY_AGG(lin.estado) FILTER (WHERE lin.id IS NOT NULL))[1] as linea_estado,
        (ARRAY_AGG(pt.nombre) FILTER (WHERE lin.id IS NOT NULL))[1] as plan_nombre,
        (ARRAY_AGG(pt.costo) FILTER (WHERE lin.id IS NOT NULL))[1] as plan_costo,
        (ARRAY_AGG(t.nombre) FILTER (WHERE lin.id IS NOT NULL))[1] as telefonia_nombre,
        (ARRAY_AGG(p.id) FILTER (WHERE lin.id IS NOT NULL))[1] as personal_id,
        (ARRAY_AGG(p.nombre) FILTER (WHERE lin.id IS NOT NULL))[1] as personal_nombre,
        (ARRAY_AGG(p.cargo) FILTER (WHERE lin.id IS NOT NULL))[1] as personal_cargo,
        (ARRAY_AGG(p.departamento) FILTER (WHERE lin.id IS NOT NULL))[1] as personal_departamento
      FROM activo a
      JOIN celulares cel ON a.id = cel.activo_id
      LEFT JOIN lugar l ON a.lugar_id = l.id
      LEFT JOIN marca m ON a.marca_id = m.id
      LEFT JOIN proveedor prov ON a.proveedor_id = prov.id
      LEFT JOIN linea lin ON a.id = lin.activo_id AND lin.estado != 'BAJA'
      LEFT JOIN plan_telefonia pt ON lin.plan_id = pt.id
      LEFT JOIN telefonia t ON pt.telefonia_id = t.id
      LEFT JOIN v_personal p ON lin.personal_id = p.id
      WHERE a.tipo_activo = 'CELULAR'
    `;

    const params: unknown[] = [];
    let paramCount = 1;

    if (filters.search && filters.search.trim() !== '') {
      query += ` AND (
        a.codigo ILIKE $${paramCount} OR 
        a.nombre ILIKE $${paramCount} OR 
        cel.modelo ILIKE $${paramCount} OR 
        a.serie ILIKE $${paramCount} OR 
        cel.imei_1 ILIKE $${paramCount} OR 
        cel.imei_2 ILIKE $${paramCount} OR 
        l.nombre ILIKE $${paramCount} OR 
        m.nombre ILIKE $${paramCount}
      )`;
      params.push(`%${filters.search.trim()}%`);
      paramCount++;
    }

    if (filters.estado_operativo && filters.estado_operativo !== 'TODOS') {
      query += ` AND cel.estado_operativo = $${paramCount}`;
      params.push(filters.estado_operativo);
      paramCount++;
    }

    if (filters.marca_id) {
      query += ` AND a.marca_id = $${paramCount}`;
      params.push(filters.marca_id);
      paramCount++;
    }

    if (filters.lugar_id) {
      query += ` AND a.lugar_id = $${paramCount}`;
      params.push(filters.lugar_id);
      paramCount++;
    }

    if (filters.telefonia_id) {
      query += ` AND t.id = $${paramCount}`;
      params.push(filters.telefonia_id);
      paramCount++;
    }

    query += ` GROUP BY a.id, cel.activo_id, l.id, m.id, prov.id`;

    if (filters.disponibles_para_linea === 'true') {
      query += ` HAVING COUNT(lin.id) < (CASE WHEN cel.imei_2 IS NOT NULL AND TRIM(cel.imei_2) != '' THEN 2 ELSE 1 END) AND COALESCE(cel.estado_operativo, 'DISPONIBLE') NOT IN ('BAJA', 'DESHABILITADO')`;
    }

    query += ` ORDER BY a.codigo ASC`;

    const result = await this.db.query(query, params);
    return result.rows;
  }

  async getCelularPorId(id: number) {
    const query = `
      SELECT 
        a.id,
        a.codigo,
        a.nombre,
        a.serie,
        a.estado as activo_estado,
        a.clasificacion,
        a.imagen,
        a.descripcion,
        a.fecha_adquisicion AS fecha_adquision,
        a.costo_adquisicion AS costo_adquision,
        a.lugar_id,
        l.nombre as lugar_nombre,
        a.marca_id,
        m.nombre as marca_nombre,
        prov.id as proveedor_id,
        prov.nombre as proveedor_nombre,
        cel.modelo,
        cel.procesador,
        cel.memoria,
        cel.capacidad_disco,
        cel.imei_1,
        cel.imei_2,
        COALESCE(cel.estado_operativo, 'DISPONIBLE') as estado_operativo,
        cel.fecha_baja,
        cel.motivo_baja,
        cel.accesorios,
        (CASE WHEN cel.imei_2 IS NOT NULL AND TRIM(cel.imei_2) != '' THEN 2 ELSE 1 END)::int as max_lineas,
        COUNT(lin.id)::int as total_lineas_asignadas,
        (
          COUNT(lin.id) < (CASE WHEN cel.imei_2 IS NOT NULL AND TRIM(cel.imei_2) != '' THEN 2 ELSE 1 END)
          AND COALESCE(cel.estado_operativo, 'DISPONIBLE') NOT IN ('BAJA', 'DESHABILITADO')
        ) as disponible_para_linea,
        COALESCE(
          json_agg(
            json_build_object(
              'id', lin.id,
              'numero', lin.numero,
              'estado', lin.estado,
              'plan_nombre', pt.nombre,
              'telefonia_nombre', t.nombre,
              'personal_id', p.id,
              'personal_nombre', p.nombre,
              'personal_cargo', p.cargo,
              'personal_departamento', p.departamento
            )
          ) FILTER (WHERE lin.id IS NOT NULL),
          '[]'::json
        ) as lineas_asignadas,
        (ARRAY_AGG(lin.id) FILTER (WHERE lin.id IS NOT NULL))[1] as linea_id,
        (ARRAY_AGG(lin.numero) FILTER (WHERE lin.id IS NOT NULL))[1] as linea_numero,
        (ARRAY_AGG(lin.estado) FILTER (WHERE lin.id IS NOT NULL))[1] as linea_estado,
        (ARRAY_AGG(pt.nombre) FILTER (WHERE lin.id IS NOT NULL))[1] as plan_nombre,
        (ARRAY_AGG(pt.costo) FILTER (WHERE lin.id IS NOT NULL))[1] as plan_costo,
        (ARRAY_AGG(t.nombre) FILTER (WHERE lin.id IS NOT NULL))[1] as telefonia_nombre,
        (ARRAY_AGG(p.id) FILTER (WHERE lin.id IS NOT NULL))[1] as personal_id,
        (ARRAY_AGG(p.nombre) FILTER (WHERE lin.id IS NOT NULL))[1] as personal_nombre,
        (ARRAY_AGG(p.cargo) FILTER (WHERE lin.id IS NOT NULL))[1] as personal_cargo,
        (ARRAY_AGG(p.departamento) FILTER (WHERE lin.id IS NOT NULL))[1] as personal_departamento
      FROM activo a
      JOIN celulares cel ON a.id = cel.activo_id
      LEFT JOIN lugar l ON a.lugar_id = l.id
      LEFT JOIN marca m ON a.marca_id = m.id
      LEFT JOIN proveedor prov ON a.proveedor_id = prov.id
      LEFT JOIN linea lin ON a.id = lin.activo_id AND lin.estado != 'BAJA'
      LEFT JOIN plan_telefonia pt ON lin.plan_id = pt.id
      LEFT JOIN telefonia t ON pt.telefonia_id = t.id
      LEFT JOIN v_personal p ON lin.personal_id = p.id
      WHERE a.tipo_activo = 'CELULAR' AND a.id = $1
      GROUP BY a.id, cel.activo_id, l.id, m.id, prov.id
    `;
    const result = await this.db.query(query, [id]);
    return result.rows[0] || null;
  }

  async actualizarEstadoCelular(id: number, dto: EstadoCelularDto, usuarioId?: number, ip?: string) {
    const client = await this.db.getPool().connect();
    try {
      const { estado_operativo, accesorios, motivo } = dto;
      await client.query('BEGIN');

      const prevResult = await client.query('SELECT * FROM celulares WHERE activo_id = $1', [id]);
      if (prevResult.rows.length === 0) {
        await client.query('ROLLBACK');
        throw new NotFoundException('Celular no encontrado');
      }

      const anterior = prevResult.rows[0];

      const result = await client.query(
        `UPDATE celulares 
         SET estado_operativo = $1,
             accesorios = COALESCE($2, accesorios),
             fecha_baja = CASE WHEN $1 = 'BAJA' THEN COALESCE(fecha_baja, CURRENT_DATE) ELSE NULL END,
             motivo_baja = CASE WHEN $1 = 'BAJA' THEN COALESCE($3, motivo_baja) ELSE NULL END
         WHERE activo_id = $4 
         RETURNING *`,
        [estado_operativo, accesorios !== undefined ? accesorios : null, motivo || null, id],
      );

      let nuevoActivoEstado = 'DISPONIBLE';
      if (estado_operativo === 'ACTIVO') nuevoActivoEstado = 'ASIGNADO';
      else if (estado_operativo === 'BAJA' || estado_operativo === 'DESHABILITADO') nuevoActivoEstado = 'DESUSO';

      await client.query('UPDATE activo SET estado = $1 WHERE id = $2', [nuevoActivoEstado, id]);

      await this.auditoria.registrar(client, {
        tabla_afectada: 'celulares',
        registro_id: id,
        accion: 'ACTUALIZAR_ESTADO',
        datos_anteriores: anterior,
        datos_nuevos: result.rows[0],
        usuario_id: usuarioId || null,
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async darDeBajaCelular(id: number, motivoBaja: string, fechaBaja?: string, usuarioId?: number, ip?: string) {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');

      const prevResult = await client.query('SELECT * FROM celulares WHERE activo_id = $1', [id]);
      if (prevResult.rows.length === 0) {
        await client.query('ROLLBACK');
        throw new NotFoundException('Celular no encontrado');
      }

      const anterior = prevResult.rows[0];
      const fechaBajaFinal = fechaBaja || new Date().toISOString().split('T')[0];

      const result = await client.query(
        `UPDATE celulares 
         SET estado_operativo = 'BAJA',
             fecha_baja = $1,
             motivo_baja = $2
         WHERE activo_id = $3 
         RETURNING *`,
        [fechaBajaFinal, motivoBaja.trim(), id],
      );

      await client.query("UPDATE activo SET estado = 'DESUSO' WHERE id = $1", [id]);

      await this.auditoria.registrar(client, {
        tabla_afectada: 'celulares',
        registro_id: id,
        accion: 'BAJA',
        datos_anteriores: anterior,
        datos_nuevos: result.rows[0],
        usuario_id: usuarioId || null,
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async getHistorialLinea(id: number) {
    const result = await this.db.query(
      `SELECT 
        h.*,
        pa.nombre as personal_anterior_nombre,
        pn.nombre as personal_nuevo_nombre,
        pla.nombre as plan_anterior_nombre,
        pln.nombre as plan_nuevo_nombre,
        aa.codigo as activo_anterior_codigo,
        cel_a.modelo as activo_anterior_modelo,
        an.codigo as activo_nuevo_codigo,
        cel_n.modelo as activo_nuevo_modelo,
        u.nombre as usuario_nombre
      FROM historial_linea h
      LEFT JOIN v_personal pa ON h.personal_anterior_id = pa.id
      LEFT JOIN v_personal pn ON h.personal_nuevo_id = pn.id
      LEFT JOIN plan_telefonia pla ON h.plan_anterior_id = pla.id
      LEFT JOIN plan_telefonia pln ON h.plan_nuevo_id = pln.id
      LEFT JOIN activo aa ON h.activo_anterior_id = aa.id
      LEFT JOIN celulares cel_a ON aa.id = cel_a.activo_id
      LEFT JOIN activo an ON h.activo_nuevo_id = an.id
      LEFT JOIN celulares cel_n ON an.id = cel_n.activo_id
      LEFT JOIN usuario u ON h.usuario_id = u.id
      WHERE h.linea_id = $1
      ORDER BY h.fecha DESC`,
      [id],
    );
    return result.rows;
  }

  async getEstadisticas() {
    const statsQuery = `
      SELECT 
        COUNT(*)::int as total_lineas,
        COUNT(CASE WHEN l.estado = 'ACTIVA' THEN 1 END)::int as lineas_activas,
        COUNT(CASE WHEN l.estado = 'BAJA' THEN 1 END)::int as lineas_bajas,
        COUNT(CASE WHEN l.estado = 'DISPONIBLE' THEN 1 END)::int as lineas_disponibles,
        COALESCE(SUM(CASE WHEN l.estado != 'BAJA' THEN pt.costo ELSE 0 END), 0)::float as costo_mensual_total,
        COUNT(DISTINCT CASE WHEN l.estado = 'ACTIVA' AND l.personal_id IS NOT NULL THEN l.personal_id END)::int as total_personal_con_lineas
      FROM linea l
      LEFT JOIN plan_telefonia pt ON l.plan_id = pt.id
    `;
    const result = await this.db.query(statsQuery);
    return result.rows[0];
  }
}
