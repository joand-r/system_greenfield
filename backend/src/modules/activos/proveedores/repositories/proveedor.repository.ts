import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { CreateProveedorDto, UpdateProveedorDto } from '../dto/create-proveedor.dto';

export interface ProveedorEntity {
  id: number;
  nombre: string;
  nit: string | null;
  es_fabricante: boolean;
  es_comercializador: boolean;
  created_at?: Date;
  updated_at?: Date;
}

@Injectable()
export class ProveedorRepository {
  constructor(private readonly db: DatabaseService) {}

  async findAll(): Promise<ProveedorEntity[]> {
    const result = await this.db.query<ProveedorEntity>(
      'SELECT * FROM proveedor ORDER BY nombre ASC',
    );
    return result.rows;
  }

  async findById(id: number): Promise<ProveedorEntity | null> {
    const result = await this.db.query<ProveedorEntity>(
      'SELECT * FROM proveedor WHERE id = $1',
      [id],
    );
    return result.rows[0] || null;
  }

  async create(dto: CreateProveedorDto): Promise<ProveedorEntity> {
    const result = await this.db.query<ProveedorEntity>(
      `INSERT INTO proveedor (nombre, nit, es_fabricante, es_comercializador)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [dto.nombre.trim(), dto.nit?.trim() || null, dto.es_fabricante ?? false, dto.es_comercializador ?? false],
    );
    return result.rows[0];
  }

  async update(id: number, dto: UpdateProveedorDto): Promise<ProveedorEntity> {
    const result = await this.db.query<ProveedorEntity>(
      `UPDATE proveedor
          SET nombre = $1,
              nit = $2,
              es_fabricante = COALESCE($3, es_fabricante),
              es_comercializador = COALESCE($4, es_comercializador)
        WHERE id = $5 RETURNING *`,
      [dto.nombre.trim(), dto.nit?.trim() || null, dto.es_fabricante ?? null, dto.es_comercializador ?? null, id],
    );
    return result.rows[0];
  }

  async countActivosByProveedorId(id: number): Promise<number> {
    const result = await this.db.query('SELECT COUNT(*) FROM activo WHERE proveedor_id = $1', [id]);
    return parseInt(result.rows[0].count, 10);
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db.query('DELETE FROM proveedor WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  }
}
