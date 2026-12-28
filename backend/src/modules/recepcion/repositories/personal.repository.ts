import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { Fila } from '@/database/fila';
import { COLUMNAS_FICHA, SET_FICHA, valoresFicha, type DatosFicha } from '../domain/ficha';

const FICHA = `p.id::int AS id, p.nombre, d.nombre AS departamento, c.nombre AS cargo, p.estado, p.ci, p.zona, p.tipo, ${COLUMNAS_FICHA}
  FROM personal p LEFT JOIN cargo c ON c.id = p.cargo_id LEFT JOIN departamento d ON d.id = c.departamento_id`;

export type ColumnaDocumento = 'carnet_pdf_id' | 'licencia_pdf_id';

@Injectable()
export class PersonalRepository {
  constructor(private readonly db: DatabaseService) {}

  async listar(conFamilia: boolean): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT ${FICHA} ${conFamilia ? '' : "WHERE p.tipo <> 'FAMILIA'"} ORDER BY (p.estado = 'ACTIVO') DESC, lower(p.nombre), p.id`,
    );
    return r.rows;
  }

  async buscar(id: number | null): Promise<Fila | undefined> {
    const r = await this.db.query(`SELECT ${FICHA} WHERE p.id = $1`, [id]);
    return r.rows[0];
  }

  async actualizarFicha(id: number | null, v: DatosFicha): Promise<void> {
    await this.db.query(
      `UPDATE personal SET ${SET_FICHA}, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
      valoresFicha(id, v),
    );
  }

  async guardarDocumento(columna: ColumnaDocumento, id: number | null, publicId: string | null): Promise<void> {
    await this.db.query(`UPDATE personal SET ${columna} = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1`, [
      id,
      publicId,
    ]);
  }

  async quitarDocumento(columna: ColumnaDocumento, id: number | null): Promise<void> {
    await this.db.query(`UPDATE personal SET ${columna} = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $1`, [id]);
  }

  async idDocumento(columna: ColumnaDocumento, id: number | null): Promise<string | null> {
    const r = await this.db.query(`SELECT ${columna} AS doc FROM personal WHERE id = $1`, [id]);
    return r.rows[0]?.doc ?? null;
  }
}
