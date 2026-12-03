import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';
import { TelefoniaEntity } from '../entities/telefonia.entity';
import { CreateTelefoniaDto } from '../dto/create-telefonia.dto';

@Injectable()
export class TelefoniaRepository {
  constructor(
    private readonly db: DatabaseService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async findAll(): Promise<TelefoniaEntity[]> {
    const result = await this.db.query<TelefoniaEntity>('SELECT * FROM telefonia ORDER BY nombre ASC');
    return result.rows;
  }

  async findById(id: number): Promise<TelefoniaEntity | null> {
    const result = await this.db.query<TelefoniaEntity>('SELECT * FROM telefonia WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  async countPlanesByTelefoniaId(id: number): Promise<number> {
    const res = await this.db.query('SELECT COUNT(*) FROM plan_telefonia WHERE telefonia_id = $1', [id]);
    return parseInt(res.rows[0]?.count || '0', 10);
  }

  async create(dto: CreateTelefoniaDto, usuarioId?: number, ip?: string): Promise<TelefoniaEntity> {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      const result = await client.query(
        'INSERT INTO telefonia (nombre) VALUES ($1) RETURNING *',
        [dto.nombre.trim()]
      );
      const nueva = result.rows[0];

      await this.auditoria.registrar(client, {
        tabla_afectada: 'telefonia',
        registro_id: nueva.id,
        accion: 'CREAR',
        datos_nuevos: nueva,
        usuario_id: usuarioId || null,
        ip_usuario: ip || null,
      });

      await client.query('COMMIT');
      return nueva;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async update(id: number, dto: CreateTelefoniaDto, usuarioId?: number, ip?: string): Promise<TelefoniaEntity | null> {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      const prev = await client.query('SELECT * FROM telefonia WHERE id = $1', [id]);
      if (prev.rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }

      const result = await client.query(
        'UPDATE telefonia SET nombre = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
        [dto.nombre.trim(), id]
      );
      const updated = result.rows[0];

      await this.auditoria.registrar(client, {
        tabla_afectada: 'telefonia',
        registro_id: id,
        accion: 'ACTUALIZAR',
        datos_anteriores: prev.rows[0],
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

  async delete(id: number, usuarioId?: number, ip?: string): Promise<boolean> {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      const prev = await client.query('SELECT * FROM telefonia WHERE id = $1', [id]);
      if (prev.rows.length === 0) {
        await client.query('ROLLBACK');
        return false;
      }

      await client.query('DELETE FROM telefonia WHERE id = $1', [id]);

      await this.auditoria.registrar(client, {
        tabla_afectada: 'telefonia',
        registro_id: id,
        accion: 'ELIMINAR',
        datos_anteriores: prev.rows[0],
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
}
