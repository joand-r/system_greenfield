import type { Fila } from '@/database/fila';
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';

export interface CatalogoConfig {
  tabla: 'accesorio' | 'tipo_mantenimiento' | 'taller';
  columnas: string[];
  orden: string;
  usadoEn: { tabla: string; columna: string }[];
}

export const CATALOGOS: Record<string, CatalogoConfig> = {
  accesorio: {
    tabla: 'accesorio',
    columnas: ['nombre', 'tipo_vehiculo', 'detalle', 'estado'],
    orden: 'nombre ASC',
    usadoEn: [{ tabla: 'revision_accesorio', columna: 'accesorio_id' }],
  },
  tipo_mantenimiento: {
    tabla: 'tipo_mantenimiento',
    columnas: ['nombre', 'detalle', 'estado'],
    orden: 'nombre ASC',
    usadoEn: [{ tabla: 'mantenimiento_detalle', columna: 'tipo_mantenimiento_id' }],
  },
  taller: {
    tabla: 'taller',
    columnas: ['nombre', 'direccion', 'estado'],
    orden: 'nombre ASC',
    usadoEn: [{ tabla: 'actividad_mantenimiento', columna: 'taller_id' }],
  },
};

@Injectable()
export class CatalogoVehiculoRepository {
  constructor(private readonly db: DatabaseService) {}

  async findAll(c: CatalogoConfig, soloActivos = false): Promise<Fila[]> {
    const where = soloActivos ? `WHERE estado = 'ACTIVO'` : '';
    const r = await this.db.query(`SELECT * FROM ${c.tabla} ${where} ORDER BY ${c.orden}`);
    return r.rows;
  }

  async findById(c: CatalogoConfig, id: number): Promise<Fila | null> {
    const r = await this.db.query(`SELECT * FROM ${c.tabla} WHERE id = $1`, [id]);
    return r.rows[0] || null;
  }

  async create(c: CatalogoConfig, entrada: object): Promise<Fila> {
    const datos = entrada as Record<string, unknown>;
    const cols = c.columnas.filter((k) => datos[k] !== undefined && datos[k] !== '');
    const vals = cols.map((k) => (typeof datos[k] === 'string' ? datos[k].trim() : datos[k]));
    const r = await this.db.query(
      `INSERT INTO ${c.tabla} (${cols.join(', ')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING *`,
      vals,
    );
    return r.rows[0];
  }

  async update(c: CatalogoConfig, id: number, entrada: object): Promise<Fila> {
    const datos = entrada as Record<string, unknown>;
    const vals = c.columnas.map((k) => (typeof datos[k] === 'string' ? datos[k].trim() || null : (datos[k] ?? null)));
    const sets = c.columnas.map((k, i) => `${k} = $${i + 1}`).join(', ');
    const r = await this.db.query(`UPDATE ${c.tabla} SET ${sets} WHERE id = $${c.columnas.length + 1} RETURNING *`, [
      ...vals,
      id,
    ]);
    return r.rows[0];
  }

  async contarUsos(c: CatalogoConfig, id: number): Promise<number> {
    let total = 0;
    for (const u of c.usadoEn) {
      const r = await this.db.query(`SELECT COUNT(*)::int AS n FROM ${u.tabla} WHERE ${u.columna} = $1`, [id]);
      total += r.rows[0].n;
    }
    return total;
  }

  async delete(c: CatalogoConfig, id: number): Promise<boolean> {
    const r = await this.db.query(`DELETE FROM ${c.tabla} WHERE id = $1`, [id]);
    return (r.rowCount ?? 0) > 0;
  }
}
