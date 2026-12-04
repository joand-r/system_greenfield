import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';

export interface MarcaEntity {
  id: number;
  nombre: string;
  descripcion?: string | null;
  created_at?: Date;
  updated_at?: Date;
}

@Injectable()
export class MarcaRepository {
  constructor(private readonly db: DatabaseService) {}

  async findAll(): Promise<MarcaEntity[]> {
    const result = await this.db.query<MarcaEntity>('SELECT * FROM marca ORDER BY nombre ASC');
    return result.rows;
  }

  async findById(id: number): Promise<MarcaEntity | null> {
    const result = await this.db.query<MarcaEntity>('SELECT * FROM marca WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  async create(nombre: string, descripcion?: string): Promise<MarcaEntity> {
    const result = await this.db.query<MarcaEntity>(
      'INSERT INTO marca (nombre, descripcion) VALUES ($1, $2) RETURNING *',
      [nombre.trim(), descripcion?.trim() || null],
    );
    return result.rows[0];
  }

  async update(id: number, nombre: string, descripcion?: string): Promise<MarcaEntity> {
    const result = await this.db.query<MarcaEntity>(
      'UPDATE marca SET nombre = $1, descripcion = $2 WHERE id = $3 RETURNING *',
      [nombre.trim(), descripcion?.trim() || null, id],
    );
    return result.rows[0];
  }

  async countActivosByMarcaId(id: number): Promise<number> {
    const result = await this.db.query('SELECT COUNT(*) FROM activo WHERE marca_id = $1', [id]);
    return parseInt(result.rows[0].count, 10);
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db.query('DELETE FROM marca WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  }
}
