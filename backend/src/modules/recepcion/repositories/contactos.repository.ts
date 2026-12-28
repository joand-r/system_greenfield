import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { Fila } from '@/database/fila';

const COLUMNAS = `id::int AS id, nombre, empresa, cargo, categoria, telefono, telefono2, email, direccion, nota, activo, created_at AS "creadoEn"`;

export interface DatosContacto {
  nombre: string | null;
  empresa: string | null;
  cargo: string | null;
  categoria: string;
  telefono: string | null;
  telefono2: string | null;
  email: string | null;
  direccion: string | null;
  nota: string | null;
}

@Injectable()
export class ContactosRepository {
  constructor(private readonly db: DatabaseService) {}

  async listar(): Promise<Fila[]> {
    const r = await this.db.query(`SELECT ${COLUMNAS} FROM rec_contacto ORDER BY activo DESC, lower(nombre), id`);
    return r.rows;
  }

  async buscar(id: number | null): Promise<Fila | undefined> {
    const r = await this.db.query(`SELECT ${COLUMNAS} FROM rec_contacto WHERE id = $1`, [id]);
    return r.rows[0];
  }

  async insertar(v: DatosContacto, usuarioId: number | null): Promise<number> {
    const r = await this.db.query(
      `INSERT INTO rec_contacto (nombre, empresa, cargo, categoria, telefono, telefono2, email, direccion, nota, creado_por)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id::int AS id`,
      [v.nombre, v.empresa, v.cargo, v.categoria, v.telefono, v.telefono2, v.email, v.direccion, v.nota, usuarioId],
    );
    return r.rows[0].id;
  }

  async actualizar(id: number | null, v: DatosContacto): Promise<void> {
    await this.db.query(
      `UPDATE rec_contacto SET nombre = $2, empresa = $3, cargo = $4, categoria = $5, telefono = $6, telefono2 = $7, email = $8, direccion = $9, nota = $10, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [id, v.nombre, v.empresa, v.cargo, v.categoria, v.telefono, v.telefono2, v.email, v.direccion, v.nota],
    );
  }

  async cambiarActivo(id: number | null, activo: boolean): Promise<void> {
    await this.db.query(`UPDATE rec_contacto SET activo = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1`, [
      id,
      activo,
    ]);
  }
}
