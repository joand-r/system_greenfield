import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { CatalogoDef, catalogoPorClave } from '../catalogos.config';

export type FilaCatalogo = Record<string, unknown>;

@Injectable()
export class CatalogosRepository {
  constructor(private readonly db: DatabaseService) {}

  async tieneAcceso(usuarioId: number, permiso: string): Promise<boolean> {
    const r = await this.db.query('SELECT fn_tiene_acceso($1, $2) AS ok', [usuarioId, permiso]);
    return !!r.rows[0]?.ok;
  }

  async opcionesDeReferencia(consulta: string): Promise<{ id: number; nombre: string }[]> {
    const r = await this.db.query(consulta);
    return r.rows.map((f) => ({ id: Number(f.id), nombre: f.nombre }));
  }

  async listar(d: CatalogoDef, padreId?: number): Promise<FilaCatalogo[]> {
    const params: number[] = [];
    let where = '';
    if (d.padre && padreId) {
      params.push(padreId);
      where = ` WHERE t.${d.padre.fk} = $1`;
    }
    const orden = d.orden
      .split(',')
      .map((o) => `t.${o.trim()}`)
      .join(', ');
    const r = await this.db.query(`${this.seleccion(d)}${where} ORDER BY ${orden}`, params);
    return r.rows;
  }

  async buscar(d: CatalogoDef, id: number): Promise<FilaCatalogo | undefined> {
    const r = await this.db.query(`${this.seleccion(d)} WHERE t.id = $1`, [id]);
    return r.rows[0];
  }

  async insertar(d: CatalogoDef, columnas: string[], valores: unknown[]): Promise<number> {
    const marcas = columnas.map((_, i) => `$${i + 1}`).join(', ');
    const r = await this.db.query(
      `INSERT INTO ${d.tabla} (${columnas.join(', ')}) VALUES (${marcas}) RETURNING id`,
      valores,
    );
    return Number(r.rows[0].id);
  }

  async actualizar(d: CatalogoDef, columnas: string[], valores: unknown[], id: number): Promise<void> {
    const asignaciones = columnas.map((c, i) => `${c} = $${i + 1}`).join(', ');
    await this.db.query(`UPDATE ${d.tabla} SET ${asignaciones} WHERE id = $${columnas.length + 1}`, [...valores, id]);
  }

  async estaEnUso(consulta: string, id: number): Promise<boolean> {
    return !!(await this.db.query(consulta, [id])).rowCount;
  }

  async tieneHijos(tabla: string, columnaPadre: string, id: number): Promise<boolean> {
    const r = await this.db.query(`SELECT 1 FROM ${tabla} WHERE ${columnaPadre} = $1 LIMIT 1`, [id]);
    return !!r.rowCount;
  }

  async eliminar(d: CatalogoDef, id: number): Promise<void> {
    await this.db.query(`DELETE FROM ${d.tabla} WHERE id = $1`, [id]);
  }

  private seleccion(d: CatalogoDef): string {
    const columnas = d.campos.map((c) => `t.${c.campo}`);
    const referencias = d.campos
      .filter((c) => c.tipo === 'ref' && c.ref)
      .map((c) => `(SELECT r.nombre FROM (${c.ref}) r WHERE r.id = t.${c.campo}) AS ${c.campo}__nombre`);
    const extras = (d.extras ?? []).map((x) => `(${x.sql}) AS ${x.campo}`);
    const hijo = d.hijo ? catalogoPorClave(d.hijo) : undefined;
    const hijos = hijo
      ? [`(SELECT COUNT(*)::int FROM ${hijo.tabla} h WHERE h.${hijo.padre!.fk} = t.id) AS n_hijos`]
      : [];
    return `SELECT t.id, ${[...columnas, ...referencias, ...extras, ...hijos].join(', ')} FROM ${d.tabla} t`;
  }
}
