import { BadRequestException, Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';
import { ActivoEntity } from '../entities/activo.entity';
import { QueryActivoDto } from '../dto/query-activo.dto';
import { CreateActivoDto } from '../dto/create-activo.dto';

@Injectable()
export class ActivoRepository {
  constructor(
    private readonly db: DatabaseService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async findAll(filters: QueryActivoDto): Promise<ActivoEntity[]> {
    const { tipo_activo, lugar_id, vista, clasificacion } = filters;

    let query = `
      SELECT 
        a.*,
        l.nombre as lugar_nombre,
        l.inicial as lugar_inicial,
        m.nombre as marca_nombre,
        p.nombre as proveedor_nombre,
        mot.placa as placa
      FROM activo a
      LEFT JOIN motorizados mot ON mot.activo_id = a.id
      LEFT JOIN lugar l ON a.lugar_id = l.id
      LEFT JOIN marca m ON a.marca_id = m.id
      LEFT JOIN proveedor p ON a.proveedor_id = p.id
      WHERE 1=1
    `;

    const params: any[] = [];
    let paramCount = 1;

    if (!vista || vista === 'servicio') {
      query += ` AND a.estado NOT IN ('TRANSFERIR','VENDIDO','DONADO','DANADO')`;
    } else if (vista === 'bajas') {
      query += ` AND a.estado IN ('VENDIDO','DONADO','DANADO')`;
    } else if (vista === 'transferidos') {
      query += ` AND a.estado = 'TRANSFERIR'`;
    }

    if (tipo_activo) {
      query += ` AND a.tipo_activo = $${paramCount}`;
      params.push(tipo_activo);
      paramCount++;
    }

    if (lugar_id) {
      query += ` AND a.lugar_id = $${paramCount}`;
      params.push(lugar_id);
      paramCount++;
    }

    if (clasificacion) {
      query += ` AND a.clasificacion = $${paramCount}`;
      params.push(clasificacion);
      paramCount++;
    }

    query += ' ORDER BY a.codigo ASC';

    const result = await this.db.query<ActivoEntity>(query, params);
    return result.rows;
  }

  async findById(id: number): Promise<any | null> {
    const query = `
      SELECT 
        a.*,
        l.nombre as lugar_nombre,
        l.inicial as lugar_inicial,
        m.nombre as marca_nombre,
        p.nombre as proveedor_nombre
      FROM activo a
      LEFT JOIN lugar l ON a.lugar_id = l.id
      LEFT JOIN marca m ON a.marca_id = m.id
      LEFT JOIN proveedor p ON a.proveedor_id = p.id
      WHERE a.id = $1
    `;
    const result = await this.db.query<ActivoEntity>(query, [id]);
    if (result.rows.length === 0) return null;

    const activo = result.rows[0];
    let datosEspecificos = null;

    switch (activo.tipo_activo) {
      case 'EQUIPO_TECNOLOGICO': {
        const tec = await this.db.query('SELECT * FROM equipos_tecnologicos WHERE activo_id = $1', [id]);
        datosEspecificos = tec.rows[0] || null;
        break;
      }
      case 'CELULAR': {
        const cel = await this.db.query('SELECT * FROM celulares WHERE activo_id = $1', [id]);
        datosEspecificos = cel.rows[0] || null;
        break;
      }
      case 'VEHICULO':
      case 'MAQUINARIA': {
        const mot = await this.db.query('SELECT * FROM motorizados WHERE activo_id = $1', [id]);
        datosEspecificos = mot.rows[0] || null;
        break;
      }
      case 'TERRENO': {
        const terr = await this.db.query('SELECT * FROM terreno WHERE activo_id = $1', [id]);
        datosEspecificos = terr.rows[0] || null;
        break;
      }
      case 'CONTENEDOR': {
        const cont = await this.db.query('SELECT * FROM contenedores WHERE activo_id = $1', [id]);
        datosEspecificos = cont.rows[0] || null;
        break;
      }
      case 'EQUIPAMIENTO_ESTACION_SERVICIO': {
        const est = await this.db.query('SELECT * FROM equipamiento_estacion_servicio WHERE activo_id = $1', [id]);
        datosEspecificos = est.rows[0] || null;
        break;
      }
      case 'EQUIPAMIENTO_VEHICULO': {
        const eqVeh = await this.db.query('SELECT * FROM equipamiento_vehiculos WHERE activo_id = $1', [id]);
        datosEspecificos = eqVeh.rows[0] || null;
        break;
      }
    }

    return {
      ...activo,
      datos_especificos: datosEspecificos,
    };
  }

  /** URL de la imagen guardada del activo (null si no tiene o no existe) */
  async imagenDe(id: number): Promise<string | null> {
    const r = await this.db.query('SELECT imagen FROM activo WHERE id = $1', [id]);
    return r.rows[0]?.imagen || null;
  }

  /** ¿Otro activo usa esta misma imagen? (así nunca se borra una foto que alguien más está usando) */
  async imagenEnUso(url: string, exceptoId: number): Promise<boolean> {
    const r = await this.db.query('SELECT 1 FROM activo WHERE imagen = $1 AND id <> $2 LIMIT 1', [url, exceptoId]);
    return r.rows.length > 0;
  }

  /** Código escrito a mano: mayúsculas, sin espacios sobrantes, obligatorio */
  private normalizarCodigoManual(v: unknown): string {
    const c = typeof v === 'string' ? v.trim().toUpperCase().replace(/\s+/g, ' ') : '';
    if (!c) throw new BadRequestException('El código del equipo es obligatorio');
    if (c.length > 50) throw new BadRequestException('El código del equipo es demasiado largo (máximo 50 caracteres)');
    if (!/^[A-Z0-9][A-Z0-9 ._/-]*$/.test(c)) throw new BadRequestException('El código solo puede tener letras, números y los signos - _ . /');
    return c;
  }

  private async verificarCodigoLibre(client: { query: (sql: string, p?: any[]) => Promise<any> }, codigo: string, exceptoId?: number): Promise<void> {
    const r = await client.query('SELECT nombre FROM activo WHERE codigo = $1 AND ($2::bigint IS NULL OR id <> $2) LIMIT 1', [codigo, exceptoId ?? null]);
    if (r.rows.length) throw new BadRequestException(`Ya existe un activo con el código ${codigo} (${r.rows[0].nombre})`);
  }

  async getNextCodigo(lugarId: number): Promise<string> {
    const result = await this.db.query('SELECT generar_codigo_activo($1) as codigo', [lugarId]);
    return result.rows[0]?.codigo || 'GEN-0001';
  }

  async create(dto: CreateActivoDto, usuarioId?: number, ip?: string): Promise<any> {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');

      // Maquinaria: el código lo escriben ellos (es el identificador que ya usan); el resto se genera solo
      let codigo: string;
      if (dto.tipo_activo === 'MAQUINARIA') {
        codigo = this.normalizarCodigoManual(dto.codigo);
        await this.verificarCodigoLibre(client, codigo);
      } else {
        const codigoResult = await client.query('SELECT generar_codigo_activo($1) as codigo', [dto.lugar_id]);
        codigo = codigoResult.rows[0]?.codigo;
      }

      const activoResult = await client.query(
        `INSERT INTO activo (
          nombre, tipo_activo, clasificacion, codigo, serie, imagen, estado, descripcion,
          fecha_adquision, costo_adquision, tipo_constancia, nro_constancia,
          lugar_id, marca_id, proveedor_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        RETURNING *`,
        [
          dto.nombre,
          dto.tipo_activo,
          dto.clasificacion || 'FIJO',
          codigo,
          dto.serie || null,
          dto.imagen || null,
          dto.estado || null,
          dto.descripcion || null,
          dto.fecha_adquision || null,
          dto.costo_adquision || null,
          dto.tipo_constancia || null,
          dto.nro_constancia || null,
          dto.lugar_id,
          dto.marca_id || null,
          dto.proveedor_id || null,
        ],
      );

      const nuevoActivo = activoResult.rows[0];
      const activoId = nuevoActivo.id;
      const datos_especificos = dto.datos_especificos;

      if (datos_especificos) {
        switch (dto.tipo_activo) {
          case 'EQUIPO_TECNOLOGICO':
            await client.query(
              `INSERT INTO equipos_tecnologicos 
               (activo_id, modelo, procesador, memoria, capacidad_disco)
               VALUES ($1, $2, $3, $4, $5)`,
              [
                activoId,
                datos_especificos.modelo || null,
                datos_especificos.procesador || null,
                datos_especificos.memoria || null,
                datos_especificos.capacidad_disco || null,
              ],
            );
            break;

          case 'CELULAR':
            await client.query(
              `INSERT INTO celulares 
               (activo_id, modelo, procesador, memoria, capacidad_disco, imei_1, imei_2)
               VALUES ($1, $2, $3, $4, $5, $6, $7)`,
              [
                activoId,
                datos_especificos.modelo || null,
                datos_especificos.procesador || null,
                datos_especificos.memoria || null,
                datos_especificos.capacidad_disco || null,
                datos_especificos.imei_1 || null,
                datos_especificos.imei_2 || null,
              ],
            );
            break;

          case 'VEHICULO':
          case 'MAQUINARIA':
            await client.query(
              `INSERT INTO motorizados 
               (activo_id, tipo_vehiculo, modelo, anho, motor, chasis, color, placa)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
              [
                activoId,
                datos_especificos.tipo_vehiculo || null,
                datos_especificos.modelo || null,
                datos_especificos.anho || null,
                datos_especificos.motor || null,
                datos_especificos.chasis || null,
                datos_especificos.color || null,
                datos_especificos.placa || null,
              ],
            );
            break;

          case 'TERRENO':
            await client.query(
              `INSERT INTO terreno 
               (activo_id, folio, nro_registro, area, ubicacion)
               VALUES ($1, $2, $3, $4, $5)`,
              [
                activoId,
                datos_especificos.folio || null,
                datos_especificos.nro_registro || null,
                datos_especificos.area || null,
                datos_especificos.ubicacion || null,
              ],
            );
            break;

          case 'CONTENEDOR':
            await client.query(
              `INSERT INTO contenedores 
               (activo_id, tipo_contenedor, dimensiones, codigo_identificador)
               VALUES ($1, $2, $3, $4)`,
              [
                activoId,
                datos_especificos.tipo_contenedor || null,
                datos_especificos.dimensiones || null,
                datos_especificos.codigo_identificador || null,
              ],
            );
            break;

          case 'EQUIPAMIENTO_ESTACION_SERVICIO':
            await client.query(
              `INSERT INTO equipamiento_estacion_servicio 
               (activo_id, tipo_equipamiento)
               VALUES ($1, $2)`,
              [activoId, datos_especificos.tipo_equipamiento || null],
            );
            break;

          case 'EQUIPAMIENTO_VEHICULO':
            await client.query(
              `INSERT INTO equipamiento_vehiculos 
               (activo_id, tipo_equipamiento)
               VALUES ($1, $2)`,
              [activoId, datos_especificos.tipo_equipamiento || null],
            );
            break;
        }
      }

      await this.auditoria.registrar(client, {
        usuario_id: usuarioId || null,
        accion: 'CREAR',
        tabla_afectada: 'activo',
        registro_id: activoId,
        datos_nuevos: { ...nuevoActivo, datos_especificos },
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return { ...nuevoActivo, datos_especificos };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async update(id: number, dto: any, usuarioId?: number, ip?: string): Promise<any> {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');

      const anteriorResult = await client.query('SELECT * FROM activo WHERE id = $1', [id]);
      if (anteriorResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }

      const datosAnteriores = anteriorResult.rows[0];
      const tipo_activo = datosAnteriores.tipo_activo;

      // Maquinaria: el código se puede corregir (es el que usan ellos); no se repite
      if (tipo_activo === 'MAQUINARIA' && dto.codigo !== undefined && dto.codigo !== datosAnteriores.codigo) {
        const nuevoCodigo = this.normalizarCodigoManual(dto.codigo);
        if (nuevoCodigo !== datosAnteriores.codigo) {
          await this.verificarCodigoLibre(client, nuevoCodigo, id);
          await client.query('UPDATE activo SET codigo = $1 WHERE id = $2', [nuevoCodigo, id]);
        }
      }

      const activoResult = await client.query(
        `UPDATE activo SET
          nombre = $1, clasificacion = COALESCE($2, clasificacion), serie = $3, imagen = $4, estado = $5, descripcion = $6,
          fecha_adquision = $7, costo_adquision = $8, tipo_constancia = $9,
          nro_constancia = $10, lugar_id = $11, marca_id = $12, proveedor_id = $13
        WHERE id = $14 RETURNING *`,
        [
          dto.nombre,
          dto.clasificacion || null,
          dto.serie,
          dto.imagen,
          dto.estado,
          dto.descripcion,
          dto.fecha_adquision,
          dto.costo_adquision,
          dto.tipo_constancia,
          dto.nro_constancia,
          dto.lugar_id,
          dto.marca_id,
          dto.proveedor_id,
          id,
        ],
      );

      const activoActualizado = activoResult.rows[0];
      const datos_especificos = dto.datos_especificos;

      if (datos_especificos) {
        switch (tipo_activo) {
          case 'EQUIPO_TECNOLOGICO':
            await client.query(
              `UPDATE equipos_tecnologicos 
               SET modelo = $1, procesador = $2, memoria = $3, capacidad_disco = $4
               WHERE activo_id = $5`,
              [
                datos_especificos.modelo,
                datos_especificos.procesador,
                datos_especificos.memoria,
                datos_especificos.capacidad_disco,
                id,
              ],
            );
            break;

          case 'CELULAR':
            await client.query(
              `INSERT INTO celulares (activo_id, modelo, procesador, memoria, capacidad_disco, imei_1, imei_2)
               VALUES ($1, $2, $3, $4, $5, $6, $7)
               ON CONFLICT (activo_id) DO UPDATE 
               SET modelo = $2, procesador = $3, memoria = $4, capacidad_disco = $5, imei_1 = $6, imei_2 = $7`,
              [
                id,
                datos_especificos.modelo || null,
                datos_especificos.procesador || null,
                datos_especificos.memoria || null,
                datos_especificos.capacidad_disco || null,
                datos_especificos.imei_1 || null,
                datos_especificos.imei_2 || null,
              ],
            );
            break;

          case 'VEHICULO':
          case 'MAQUINARIA':
            await client.query(
              `INSERT INTO motorizados (activo_id, tipo_vehiculo, modelo, anho, motor, chasis, color, placa)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
               ON CONFLICT (activo_id) DO UPDATE
               SET tipo_vehiculo = $2, modelo = $3, anho = $4, motor = $5, chasis = $6, color = $7, placa = $8`,
              [
                id,
                datos_especificos.tipo_vehiculo || null,
                datos_especificos.modelo || null,
                datos_especificos.anho || null,
                datos_especificos.motor || null,
                datos_especificos.chasis || null,
                datos_especificos.color || null,
                datos_especificos.placa || null,
              ],
            );
            break;

          case 'TERRENO':
            await client.query(
              `UPDATE terreno 
               SET folio = $1, nro_registro = $2, area = $3, ubicacion = $4
               WHERE activo_id = $5`,
              [
                datos_especificos.folio,
                datos_especificos.nro_registro,
                datos_especificos.area,
                datos_especificos.ubicacion,
                id,
              ],
            );
            break;

          case 'CONTENEDOR':
            await client.query(
              `INSERT INTO contenedores (activo_id, tipo_contenedor, dimensiones, codigo_identificador)
               VALUES ($1, $2, $3, $4)
               ON CONFLICT (activo_id) DO UPDATE SET
                 tipo_contenedor = EXCLUDED.tipo_contenedor,
                 dimensiones = EXCLUDED.dimensiones,
                 codigo_identificador = EXCLUDED.codigo_identificador`,
              [
                id,
                datos_especificos.tipo_contenedor || null,
                datos_especificos.dimensiones || null,
                datos_especificos.codigo_identificador || null,
              ],
            );
            break;

          case 'EQUIPAMIENTO_ESTACION_SERVICIO':
            await client.query(
              `INSERT INTO equipamiento_estacion_servicio (activo_id, tipo_equipamiento)
               VALUES ($1, $2)
               ON CONFLICT (activo_id) DO UPDATE SET
                 tipo_equipamiento = EXCLUDED.tipo_equipamiento`,
              [id, datos_especificos.tipo_equipamiento || null],
            );
            break;

          case 'EQUIPAMIENTO_VEHICULO':
            await client.query(
              `INSERT INTO equipamiento_vehiculos (activo_id, tipo_equipamiento)
               VALUES ($1, $2)
               ON CONFLICT (activo_id) DO UPDATE SET
                 tipo_equipamiento = EXCLUDED.tipo_equipamiento`,
              [id, datos_especificos.tipo_equipamiento || null],
            );
            break;
        }
      }

      await this.auditoria.registrar(client, {
        usuario_id: usuarioId || null,
        accion: 'EDITAR',
        tabla_afectada: 'activo',
        registro_id: id,
        datos_anteriores: datosAnteriores,
        datos_nuevos: { ...activoActualizado, datos_especificos },
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return { ...activoActualizado, datos_especificos };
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

      const result = await client.query('SELECT * FROM activo WHERE id = $1', [id]);
      if (result.rows.length === 0) {
        await client.query('ROLLBACK');
        return false;
      }

      const activoEliminado = result.rows[0];

      await client.query('DELETE FROM activo WHERE id = $1', [id]);

      await this.auditoria.registrar(client, {
        usuario_id: usuarioId || null,
        accion: 'ELIMINAR',
        tabla_afectada: 'activo',
        registro_id: id,
        datos_anteriores: activoEliminado,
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
