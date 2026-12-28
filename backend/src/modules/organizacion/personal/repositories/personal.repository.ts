import type { CreatePersonalDto } from '../dto/create-personal.dto';
import type { Fila } from '@/database/fila';
import { Injectable, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';
import { COLUMNAS_FICHA, SET_FICHA, valoresFicha, validarFicha } from '../../../recepcion/domain/ficha';

export interface PersonalEntity {
  id: number;
  nombre: string;
  departamento: string;
  cargo: string;
  estado?: string;
  ci?: string | null;
  zona?: string | null;
  tipo?: string;
  created_at?: Date;
  updated_at?: Date;
}

@Injectable()
export class PersonalRepository {
  constructor(
    private readonly db: DatabaseService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async findAll(soloAsignables = false): Promise<Fila[]> {
    const result = await this.db.query(
      `SELECT * FROM v_personal ${soloAsignables ? "WHERE tipo <> 'FAMILIA' " : ''}ORDER BY nombre ASC`,
    );
    return result.rows;
  }

  async findById(id: number): Promise<Fila> {
    const result = await this.db.query(
      `SELECT v.*, ${COLUMNAS_FICHA} FROM v_personal v JOIN personal p ON p.id = v.id WHERE v.id = $1`,
      [id],
    );
    return result.rows[0] || null;
  }

  async create(dto: CreatePersonalDto, usuarioId?: number, ip?: string): Promise<PersonalEntity> {
    const tipo = dto.tipo ?? 'GREENFIELD';
    if (tipo !== 'FAMILIA' && !dto.cargo_id && !(dto.departamento?.trim() && dto.cargo?.trim()))
      throw new BadRequestException('El departamento y el cargo son obligatorios');
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      const result = await client.query(
        `INSERT INTO personal (nombre, cargo_id, estado, ci, zona, tipo)
         VALUES ($1, CASE WHEN $8::text = 'FAMILIA' THEN NULL ELSE COALESCE($2::bigint, fn_cargo_id($3, $4)) END, $5, $6, $7, $8::text) RETURNING id`,
        [
          dto.nombre.trim(),
          dto.cargo_id ?? null,
          dto.departamento?.trim() || null,
          dto.cargo?.trim() || null,
          dto.estado || 'ACTIVO',
          dto.ci?.trim() || null,
          dto.zona?.trim() || null,
          tipo,
        ],
      );
      if (dto.ficha) {
        await client.query(
          `UPDATE personal p SET ${SET_FICHA} WHERE p.id = $1`,
          valoresFicha(result.rows[0].id, validarFicha(dto.ficha)),
        );
      }
      const nuevo = (await client.query('SELECT * FROM v_personal WHERE id = $1', [result.rows[0].id])).rows[0];

      await this.auditoria.registrar(client, {
        tabla_afectada: 'personal',
        registro_id: nuevo.id,
        accion: 'CREAR',
        datos_nuevos: nuevo,
        usuario_id: usuarioId || null,
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return nuevo;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async update(
    id: number,
    dto: Partial<CreatePersonalDto>,
    usuarioId?: number,
    ip?: string,
  ): Promise<PersonalEntity | null> {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      const prevResult = await client.query('SELECT * FROM v_personal WHERE id = $1', [id]);
      if (prevResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }

      const tipo = dto.tipo ?? prevResult.rows[0].tipo;
      if (
        tipo !== 'FAMILIA' &&
        !dto.cargo_id &&
        !(dto.departamento?.trim() && dto.cargo?.trim()) &&
        !prevResult.rows[0].cargo_id
      ) {
        await client.query('ROLLBACK');
        throw new BadRequestException('El departamento y el cargo son obligatorios');
      }

      const result = await client.query(
        `UPDATE personal 
         SET nombre = $1,
             cargo_id = CASE WHEN $10::text = 'FAMILIA' THEN NULL
                             ELSE COALESCE($2::bigint, CASE WHEN $3::text IS NULL THEN $8::bigint ELSE fn_cargo_id($3, $4) END) END,
             tipo = $10::text,
             estado = $5,
             ci = $6,
             zona = $7,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $9 RETURNING id`,
        [
          dto.nombre!.trim(),
          dto.cargo_id ?? null,
          dto.departamento?.trim() || null,
          dto.cargo?.trim() || null,
          dto.estado || prevResult.rows[0].estado,
          dto.ci?.trim() || prevResult.rows[0].ci,
          dto.zona === undefined ? prevResult.rows[0].zona : dto.zona?.trim() || null,
          prevResult.rows[0].cargo_id,
          id,
          tipo,
        ],
      );
      if (dto.ficha) {
        await client.query(`UPDATE personal SET ${SET_FICHA} WHERE id = $1`, valoresFicha(id, validarFicha(dto.ficha)));
      }
      const updated = (await client.query('SELECT * FROM v_personal WHERE id = $1', [result.rows[0].id])).rows[0];

      await this.auditoria.registrar(client, {
        tabla_afectada: 'personal',
        registro_id: id,
        accion: 'ACTUALIZAR',
        datos_anteriores: prevResult.rows[0],
        datos_nuevos: updated,
        usuario_id: usuarioId || null,
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return updated;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async delete(id: number, _usuarioId?: number, _ip?: string): Promise<boolean> {
    const existe = await this.db.query('SELECT 1 FROM personal WHERE id = $1', [id]);
    if (existe.rows.length === 0) return false;
    throw new BadRequestException(
      'El personal no se elimina para conservar el historial. Cambia su estado a Inactivo (No disponible).',
    );
  }
}
