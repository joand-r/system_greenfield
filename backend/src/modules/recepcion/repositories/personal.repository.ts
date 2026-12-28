import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { Fila } from '@/database/fila';

const FICHA = `p.id::int AS id, p.nombre, d.nombre AS departamento, c.nombre AS cargo, p.estado, p.ci, p.zona,
  to_char(p.fecha_nacimiento, 'YYYY-MM-DD') AS "fechaNacimiento", p.celular_personal AS "celularPersonal", p.celular_corporativo AS "celularCorporativo",
  p.emergencia_nombre AS "emergenciaNombre", p.emergencia_telefono AS "emergenciaTelefono", to_char(p.licencia_vence, 'YYYY-MM-DD') AS "licenciaVence",
  (p.carnet_pdf_id IS NOT NULL) AS "tieneCarnet", (p.licencia_pdf_id IS NOT NULL) AS "tieneLicencia"
  FROM personal p JOIN cargo c ON c.id = p.cargo_id JOIN departamento d ON d.id = c.departamento_id`;

export type ColumnaDocumento = 'carnet_pdf_id' | 'licencia_pdf_id';

export interface DatosFicha {
  fechaNacimiento: string | null;
  celularPersonal: string | null;
  celularCorporativo: string | null;
  emergenciaNombre: string | null;
  emergenciaTelefono: string | null;
  licenciaVence: string | null;
}

@Injectable()
export class PersonalRepository {
  constructor(private readonly db: DatabaseService) {}

  async listar(): Promise<Fila[]> {
    const r = await this.db.query(`SELECT ${FICHA} ORDER BY (p.estado = 'ACTIVO') DESC, lower(p.nombre), p.id`);
    return r.rows;
  }

  async buscar(id: number | null): Promise<Fila | undefined> {
    const r = await this.db.query(`SELECT ${FICHA} WHERE p.id = $1`, [id]);
    return r.rows[0];
  }

  async actualizarFicha(id: number | null, v: DatosFicha): Promise<void> {
    await this.db.query(
      `UPDATE personal SET fecha_nacimiento = $2, celular_personal = $3, celular_corporativo = $4, emergencia_nombre = $5, emergencia_telefono = $6, licencia_vence = $7, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [
        id,
        v.fechaNacimiento,
        v.celularPersonal,
        v.celularCorporativo,
        v.emergenciaNombre,
        v.emergenciaTelefono,
        v.licenciaVence,
      ],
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
