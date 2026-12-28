import { Injectable } from '@nestjs/common';
import type { PoolClient, QueryResult } from 'pg';

@Injectable()
export class PersonasRepository {
  propiedadExiste(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT 1 FROM lugar WHERE id = $1 AND tipo = 'PROPIEDAD'`, [id]);
  }

  quitarPersonalDePropiedad(c: PoolClient, lugarId: number | null): Promise<QueryResult> {
    return c.query(`DELETE FROM lugar_personal WHERE lugar_id = $1`, [lugarId]);
  }

  asignarPersonalAPropiedad(c: PoolClient, lugarId: number | null, personalId: number | null): Promise<QueryResult> {
    return c.query(`INSERT INTO lugar_personal (lugar_id, personal_id) VALUES ($1, $2)`, [lugarId, personalId]);
  }

  lugarDePersona(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT lugar_id::int AS l FROM prop_persona WHERE id = $1`, [id]);
  }

  buscarPorCi(c: PoolClient, ci: string | null, idExcluido: number | null): Promise<QueryResult> {
    return c.query(`SELECT nombre FROM prop_persona WHERE upper(btrim(ci)) = $1 AND id IS DISTINCT FROM $2`, [
      ci,
      idExcluido,
    ]);
  }

  actualizarPersona(
    c: PoolClient,
    tipo: string | null,
    nombre: string | null,
    ci: string | null,
    lugarId: number | null,
    id: number | null,
  ): Promise<QueryResult> {
    return c.query(`UPDATE prop_persona SET tipo = $1, nombre = $2, ci = $3, lugar_id = $4 WHERE id = $5`, [
      tipo,
      nombre,
      ci,
      lugarId,
      id,
    ]);
  }

  insertarPersona(
    c: PoolClient,
    tipo: string | null,
    nombre: string | null,
    ci: string | null,
    lugarId: number | null,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO prop_persona (tipo, nombre, ci, lugar_id) VALUES ($1,$2,$3,$4) RETURNING id::int AS id`,
      [tipo, nombre, ci, lugarId],
    );
  }

  lugarYEstadoDePersona(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT lugar_id::int AS l, activo FROM prop_persona WHERE id = $1`, [id]);
  }

  alternarActivoPersona(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`UPDATE prop_persona SET activo = NOT activo WHERE id = $1`, [id]);
  }

  inicialDeLugar(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT COALESCE(inicial, 'X') AS inicial FROM lugar WHERE id = $1`, [id]);
  }

  nombreDePersonal(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT nombre FROM personal WHERE id = $1`, [id]);
  }

  nombreYLugarDePersona(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT nombre, lugar_id::int AS l FROM prop_persona WHERE id = $1`, [id]);
  }

  buscarPersonaPorNombre(c: PoolClient, lugarId: number | null, nombre: string | null): Promise<QueryResult> {
    return c.query(
      `SELECT id::int AS id FROM prop_persona WHERE (lugar_id = $1 OR lugar_id IS NULL) AND activo AND lower(btrim(nombre)) = lower($2) ORDER BY (lugar_id IS NULL) LIMIT 1`,
      [lugarId, nombre],
    );
  }

  tipoEstadoYLugarDePersona(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT tipo, activo, lugar_id::int AS l FROM prop_persona WHERE id = $1`, [id]);
  }
}
