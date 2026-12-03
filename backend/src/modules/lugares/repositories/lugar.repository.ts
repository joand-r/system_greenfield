import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { PoolClient } from 'pg';
import { LugarEntity } from '../entities/lugar.entity';
import { CreateLugarDto, UpdateLugarDto } from '../dto/create-lugar.dto';

@Injectable()
export class LugarRepository {
  constructor(private readonly db: DatabaseService) {}

  /** Lugar + datos del center (si es CENTER) + nombre del responsable */
  private readonly SELECT_LUGAR = `
    SELECT l.*,
           c.zona, c.suelo, c.descripcion, c.responsable_id,
           c.superficie_ha::float AS superficie_ha,
           c.gps_lat::float       AS gps_lat,
           c.gps_lng::float       AS gps_lng,
           pe.nombre              AS responsable_nombre
      FROM lugar l
      LEFT JOIN center c    ON c.lugar_id = l.id
      LEFT JOIN personal pe ON pe.id = c.responsable_id`;

  async findAll(tipo?: string): Promise<LugarEntity[]> {
    let query = this.SELECT_LUGAR;
    const params: any[] = [];
    if (tipo) {
      query += ' WHERE l.tipo = $1';
      params.push(tipo.toUpperCase());
    }
    query += ' ORDER BY l.nombre ASC';
    const result = await this.db.query<LugarEntity>(query, params);
    return result.rows;
  }

  async findById(id: number): Promise<LugarEntity | null> {
    const result = await this.db.query<LugarEntity>(`${this.SELECT_LUGAR} WHERE l.id = $1`, [id]);
    return result.rows[0] || null;
  }

  async create(dto: CreateLugarDto): Promise<LugarEntity> {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      const tipo = dto.tipo.toUpperCase();
      const lugar = await client.query(
        'INSERT INTO lugar (nombre, inicial, tipo) VALUES ($1, $2, $3) RETURNING id',
        [dto.nombre.trim(), dto.inicial.trim().toUpperCase(), tipo],
      );
      const id = lugar.rows[0].id;
      if (tipo === 'CENTER') await this.guardarCenter(client, id, dto);
      await client.query('COMMIT');
      return (await this.findById(id)) as LugarEntity;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async update(id: number, dto: UpdateLugarDto): Promise<LugarEntity> {
    const client = await this.db.getPool().connect();
    try {
      await client.query('BEGIN');
      const tipo = dto.tipo.toUpperCase();
      await client.query(
        'UPDATE lugar SET nombre = $1, inicial = $2, tipo = $3 WHERE id = $4',
        [dto.nombre.trim(), dto.inicial.trim().toUpperCase(), tipo, id],
      );
      if (tipo === 'CENTER') await this.guardarCenter(client, id, dto);
      await client.query('COMMIT');
      return (await this.findById(id)) as LugarEntity;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /** Crea o actualiza los datos del center (lo que no se envía se conserva al editar) */
  private async guardarCenter(client: PoolClient, lugarId: number, dto: CreateLugarDto) {
    await client.query(
      `INSERT INTO center (lugar_id, zona, superficie_ha, suelo, gps_lat, gps_lng, descripcion, responsable_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (lugar_id) DO UPDATE SET
         zona = EXCLUDED.zona, superficie_ha = EXCLUDED.superficie_ha, suelo = EXCLUDED.suelo,
         gps_lat = EXCLUDED.gps_lat, gps_lng = EXCLUDED.gps_lng,
         descripcion = EXCLUDED.descripcion, responsable_id = EXCLUDED.responsable_id`,
      [
        lugarId,
        dto.zona?.trim() || null,
        dto.superficie_ha ?? null,
        dto.suelo?.trim() || null,
        dto.gps_lat ?? null,
        dto.gps_lng ?? null,
        dto.descripcion?.trim() || null,
        dto.responsable_id ?? null,
      ],
    );
  }

  async countActivosByLugarId(id: number): Promise<number> {
    const result = await this.db.query('SELECT COUNT(*) FROM activo WHERE lugar_id = $1', [id]);
    return parseInt(result.rows[0].count, 10);
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db.query('DELETE FROM lugar WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  }
}
