import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';
import { CreateMovimientoDto } from '../dto/create-movimiento.dto';
import { camposActivo } from '@/modules/activos/activos/repositories/activo.campos';

export interface MovimientoEntity {
  id: number;
  codigo_movimiento?: string;
  activo_id: number;
  tipo_movimiento?: string;
  lugar_origen_id?: number | null;
  lugar_destino_id?: number | null;
  fecha_movimiento?: Date;
  motivo?: string | null;
  responsable?: string | null;
  observaciones?: string | null;
  estado?: string;
  nuevo_activo_id?: number | null;
  activo_nombre?: string;
  activo_codigo?: string;
  activo_imagen?: string;
  lugar_origen_nombre?: string;
  lugar_destino_nombre?: string;
  nuevo_activo_codigo?: string;
  nuevo_activo_nombre?: string;
  created_at?: Date;
}

@Injectable()
export class MovimientoRepository {
  constructor(
    private readonly db: DatabaseService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async findAll(activoId?: number): Promise<MovimientoEntity[]> {
    let query = `
      SELECT 
        m.*,
        a.nombre as activo_nombre,
        a.codigo as activo_codigo,
        a.imagen as activo_imagen,
        lo.nombre as lugar_origen_nombre,
        ld.nombre as lugar_destino_nombre,
        na.codigo as nuevo_activo_codigo,
        na.nombre as nuevo_activo_nombre
      FROM movimiento m
      LEFT JOIN activo a ON m.activo_id = a.id
      LEFT JOIN lugar lo ON m.lugar_origen_id = lo.id
      LEFT JOIN lugar ld ON m.lugar_destino_id = ld.id
      LEFT JOIN activo na ON m.nuevo_activo_id = na.id
      WHERE 1=1
    `;
    const params: unknown[] = [];
    if (activoId) {
      query += ' AND m.activo_id = $1';
      params.push(activoId);
    }
    query += ' ORDER BY m.id DESC';
    const result = await this.db.query<MovimientoEntity>(query, params);
    return result.rows;
  }

  async findById(id: number): Promise<MovimientoEntity | null> {
    const query = `
      SELECT 
        m.*,
        a.nombre as activo_nombre,
        a.codigo as activo_codigo,
        lo.nombre as lugar_origen_nombre,
        ld.nombre as lugar_destino_nombre,
        na.codigo as nuevo_activo_codigo,
        na.nombre as nuevo_activo_nombre
      FROM movimiento m
      LEFT JOIN activo a ON m.activo_id = a.id
      LEFT JOIN lugar lo ON m.lugar_origen_id = lo.id
      LEFT JOIN lugar ld ON m.lugar_destino_id = ld.id
      LEFT JOIN activo na ON m.nuevo_activo_id = na.id
      WHERE m.id = $1
    `;
    const result = await this.db.query<MovimientoEntity>(query, [id]);
    return result.rows[0] || null;
  }

  async create(dto: CreateMovimientoDto, usuarioId?: number, ip?: string): Promise<MovimientoEntity> {
    const client = await this.db.getPool().connect();
    try {
      const { activo_id, lugar_origen_id, lugar_destino_id, fecha_movimiento, responsable, observaciones, estado } =
        dto;

      const estadosValidos = [
        'NUEVO',
        'USADO',
        'DISPONIBLE',
        'DANADO',
        'REPARADO',
        'DONADO',
        'VENDIDO',
        'EXTRAVIADO',
        'TRANSFERIR',
      ];
      const estadoFinal = estado ? estado.toUpperCase() : 'DISPONIBLE';
      if (!estadosValidos.includes(estadoFinal)) {
        throw new BadRequestException(
          'Estado inválido. Use: NUEVO, USADO, DISPONIBLE, DANADO, REPARADO, DONADO, VENDIDO, EXTRAVIADO o TRANSFERIR',
        );
      }

      const estadosBajaSinDestino = ['VENDIDO', 'DONADO', 'DANADO', 'EXTRAVIADO'];
      const requiereDestino = !estadosBajaSinDestino.includes(estadoFinal);

      if (requiereDestino && !lugar_destino_id) {
        throw new BadRequestException('El lugar de destino es requerido para este tipo de movimiento');
      }

      if (requiereDestino && lugar_origen_id === lugar_destino_id) {
        throw new BadRequestException('El lugar de origen y destino deben ser diferentes');
      }

      await client.query('BEGIN');

      const codigoResult = await client.query(
        `SELECT COALESCE(MAX(CAST(SUBSTRING(codigo_movimiento FROM 5) AS INTEGER)), 0) + 1 as siguiente
         FROM movimiento 
         WHERE codigo_movimiento LIKE 'MOV-%'`,
      );
      const siguiente = codigoResult.rows[0].siguiente;
      const codigo_movimiento = `MOV-${String(siguiente).padStart(3, '0')}`;

      let nuevoActivoId: number | null = null;

      if (estadoFinal === 'TRANSFERIR') {
        const activoOriginalRes = await client.query(
          `SELECT ${camposActivo('a')}, 
            et.modelo, et.procesador, et.memoria, et.capacidad_disco,
            cel.modelo as cel_modelo, cel.procesador as cel_procesador, cel.memoria as cel_memoria, cel.capacidad_disco as cel_capacidad_disco, cel.imei_1, cel.imei_2,
            mo.tipo_vehiculo, mo.modelo as mo_modelo, mo.anho as mo_anho, mo.motor, mo.chasis, mo.color, mo.placa as mo_placa,
            te.folio, te.nro_registro, te.area, te.ubicacion,
            cont.tipo_contenedor, cont.dimensiones as cont_dimensiones, cont.codigo_identificador,
            ees.tipo_equipamiento as ees_tipo,
            eve.tipo_equipamiento as eve_tipo
           FROM activo a
           LEFT JOIN equipos_tecnologicos et ON a.id = et.activo_id
           LEFT JOIN celulares cel ON a.id = cel.activo_id
           LEFT JOIN motorizados mo ON a.id = mo.activo_id
           LEFT JOIN terreno te ON a.id = te.activo_id
           LEFT JOIN contenedores cont ON a.id = cont.activo_id
           LEFT JOIN equipamiento_estacion_servicio ees ON a.id = ees.activo_id
           LEFT JOIN equipamiento_vehiculos eve ON a.id = eve.activo_id
           WHERE a.id = $1`,
          [activo_id],
        );

        if (activoOriginalRes.rows.length === 0) {
          await client.query('ROLLBACK');
          throw new NotFoundException('Activo no encontrado');
        }
        const orig = activoOriginalRes.rows[0];

        const nuevoCodigoRes = await client.query('SELECT generar_codigo_activo($1) as codigo', [lugar_destino_id]);
        const nuevoCodigo = nuevoCodigoRes.rows[0].codigo;

        const nuevoActivoRes = await client.query(
          `INSERT INTO activo (
            nombre, tipo_activo, clasificacion, codigo, serie, imagen, estado, descripcion,
            fecha_adquisicion, costo_adquisicion, tipo_constancia, nro_constancia,
            lugar_id, marca_id, proveedor_id
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
          RETURNING ${camposActivo('activo')}`,
          [
            orig.nombre,
            orig.tipo_activo,
            orig.clasificacion || 'FIJO',
            nuevoCodigo,
            orig.serie,
            orig.imagen,
            orig.estado,
            orig.descripcion,
            orig.fecha_adquision,
            orig.costo_adquision,
            orig.tipo_constancia,
            orig.nro_constancia,
            lugar_destino_id,
            orig.marca_id,
            orig.proveedor_id,
          ],
        );
        nuevoActivoId = nuevoActivoRes.rows[0].id;

        if (orig.tipo_activo === 'EQUIPO_TECNOLOGICO' && orig.modelo) {
          await client.query(
            `INSERT INTO equipos_tecnologicos (activo_id, modelo, procesador, memoria, capacidad_disco)
             VALUES ($1,$2,$3,$4,$5)`,
            [nuevoActivoId, orig.modelo, orig.procesador, orig.memoria, orig.capacidad_disco],
          );
        } else if (orig.tipo_activo === 'CELULAR' && (orig.cel_modelo || orig.imei_1 || orig.imei_2 || orig.modelo)) {
          await client.query(
            `INSERT INTO celulares (activo_id, modelo, procesador, memoria, capacidad_disco, imei_1, imei_2)
             VALUES ($1,$2,$3,$4,$5,$6,$7)`,
            [
              nuevoActivoId,
              orig.cel_modelo || orig.modelo || null,
              orig.cel_procesador || orig.procesador || null,
              orig.cel_memoria || orig.memoria || null,
              orig.cel_capacidad_disco || orig.capacidad_disco || null,
              orig.imei_1 || null,
              orig.imei_2 || null,
            ],
          );
        } else if (
          (orig.tipo_activo === 'VEHICULO' || orig.tipo_activo === 'MAQUINARIA') &&
          (orig.tipo_vehiculo || orig.mo_modelo || orig.motor || orig.chasis || orig.mo_placa)
        ) {
          await client.query(
            `INSERT INTO motorizados (activo_id, tipo_vehiculo, modelo, anho, motor, chasis, color, placa)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
            [
              nuevoActivoId,
              orig.tipo_vehiculo || null,
              orig.mo_modelo || null,
              orig.mo_anho || null,
              orig.motor || null,
              orig.chasis || null,
              orig.color || null,
              orig.mo_placa || null,
            ],
          );
        } else if (orig.tipo_activo === 'TERRENO' && orig.folio) {
          await client.query(
            `INSERT INTO terreno (activo_id, folio, nro_registro, area, ubicacion)
             VALUES ($1,$2,$3,$4,$5)`,
            [nuevoActivoId, orig.folio, orig.nro_registro, orig.area, orig.ubicacion],
          );
        } else if (
          orig.tipo_activo === 'CONTENEDOR' &&
          (orig.tipo_contenedor || orig.cont_dimensiones || orig.codigo_identificador)
        ) {
          await client.query(
            `INSERT INTO contenedores (activo_id, tipo_contenedor, dimensiones, codigo_identificador)
             VALUES ($1,$2,$3,$4)`,
            [nuevoActivoId, orig.tipo_contenedor, orig.cont_dimensiones, orig.codigo_identificador],
          );
        } else if (orig.tipo_activo === 'EQUIPAMIENTO_ESTACION_SERVICIO' && orig.ees_tipo) {
          await client.query(
            `INSERT INTO equipamiento_estacion_servicio (activo_id, tipo_equipamiento)
             VALUES ($1,$2)`,
            [nuevoActivoId, orig.ees_tipo],
          );
        } else if (orig.tipo_activo === 'EQUIPAMIENTO_VEHICULO' && orig.eve_tipo) {
          await client.query(
            `INSERT INTO equipamiento_vehiculos (activo_id, tipo_equipamiento)
             VALUES ($1,$2)`,
            [nuevoActivoId, orig.eve_tipo],
          );
        }

        await client.query('UPDATE activo SET estado = $1 WHERE id = $2', ['TRANSFERIR', activo_id]);

        await this.auditoria.registrar(client, {
          usuario_id: usuarioId || null,
          accion: 'CREAR',
          tabla_afectada: 'activo',
          registro_id: nuevoActivoId,
          datos_nuevos: { ...nuevoActivoRes.rows[0], origen_transferencia: activo_id },
          ip_usuario: ip || null,
        });
      }

      if (estadoFinal !== 'TRANSFERIR') {
        if (estadosBajaSinDestino.includes(estadoFinal)) {
          await client.query('UPDATE activo SET estado = $1 WHERE id = $2', [estadoFinal, activo_id]);
        } else {
          await client.query('UPDATE activo SET estado = $1, lugar_id = $2 WHERE id = $3', [
            estadoFinal,
            lugar_destino_id,
            activo_id,
          ]);
        }

        await this.auditoria.registrar(client, {
          usuario_id: usuarioId || null,
          accion: 'EDITAR',
          tabla_afectada: 'activo',
          registro_id: Number(activo_id),
          datos_nuevos: { estado: estadoFinal, lugar_id: lugar_destino_id || null },
          ip_usuario: ip || null,
        });
      }

      const result = await client.query(
        `INSERT INTO movimiento 
         (codigo_movimiento, activo_id, lugar_origen_id, lugar_destino_id, 
          fecha_movimiento, responsable, observaciones, estado, nuevo_activo_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) 
         RETURNING *`,
        [
          codigo_movimiento,
          activo_id,
          lugar_origen_id,
          lugar_destino_id || null,
          fecha_movimiento || new Date(),
          responsable,
          observaciones || null,
          estadoFinal,
          nuevoActivoId,
        ],
      );

      const nuevoMovimiento = result.rows[0];

      await this.auditoria.registrar(client, {
        usuario_id: usuarioId || null,
        accion: 'CREAR',
        tabla_afectada: 'movimiento',
        registro_id: nuevoMovimiento.id,
        datos_nuevos: nuevoMovimiento,
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return nuevoMovimiento;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async update(
    id: number,
    data: Partial<CreateMovimientoDto>,
    usuarioId?: number,
    ip?: string,
  ): Promise<MovimientoEntity> {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      const anteriorResult = await client.query('SELECT * FROM movimiento WHERE id = $1', [id]);
      if (anteriorResult.rows.length === 0) {
        await client.query('ROLLBACK');
        throw new NotFoundException('Movimiento no encontrado');
      }

      const datosAnteriores = anteriorResult.rows[0];

      let estadoFinal = datosAnteriores.estado;
      if (data.estado) {
        const estadosValidos = [
          'NUEVO',
          'USADO',
          'DISPONIBLE',
          'DANADO',
          'REPARADO',
          'DONADO',
          'VENDIDO',
          'EXTRAVIADO',
          'TRANSFERIR',
        ];
        estadoFinal = data.estado.toUpperCase();
        if (!estadosValidos.includes(estadoFinal)) {
          await client.query('ROLLBACK');
          throw new BadRequestException(
            'Estado inválido. Use: NUEVO, USADO, DISPONIBLE, DANADO, REPARADO, DONADO, VENDIDO, EXTRAVIADO o TRANSFERIR',
          );
        }
      }

      const result = await client.query(
        `UPDATE movimiento 
         SET fecha_movimiento = $1, responsable = $2, observaciones = $3, estado = $4
         WHERE id = $5 RETURNING *`,
        [data.fecha_movimiento, data.responsable, data.observaciones, estadoFinal, id],
      );

      const movimientoActualizado = result.rows[0];

      await this.auditoria.registrar(client, {
        usuario_id: usuarioId || null,
        accion: 'EDITAR',
        tabla_afectada: 'movimiento',
        registro_id: id,
        datos_anteriores: datosAnteriores,
        datos_nuevos: movimientoActualizado,
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return movimientoActualizado;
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

      const result = await client.query('SELECT * FROM movimiento WHERE id = $1', [id]);
      if (result.rows.length === 0) {
        await client.query('ROLLBACK');
        throw new NotFoundException('Movimiento no encontrado');
      }

      const movimientoEliminado = result.rows[0];

      await client.query('DELETE FROM movimiento WHERE id = $1', [id]);

      await this.auditoria.registrar(client, {
        usuario_id: usuarioId || null,
        accion: 'ELIMINAR',
        tabla_afectada: 'movimiento',
        registro_id: id,
        datos_anteriores: movimientoEliminado,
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
}
