import { Injectable } from '@nestjs/common';
import type { PoolClient, QueryResult } from 'pg';

@Injectable()
export class ListasRepository {
  existeEnLista(c: PoolClient, id: number | null, lista: string | null): Promise<QueryResult> {
    return c.query(`SELECT 1 FROM listas_valores_unicos WHERE id = $1 AND lista = $2`, [id, lista]);
  }

  motivoDeAjuste(c: PoolClient, nombre: string | null): Promise<QueryResult> {
    return c.query(
      `SELECT id::int AS id FROM listas_valores_unicos WHERE lista = 'motivo_ajuste' AND activo ORDER BY (LOWER(nombre) = LOWER($1)) DESC, id LIMIT 1`,
      [nombre],
    );
  }

  buscarPorNombre(c: PoolClient, lista: string | null, nombre: string | null): Promise<QueryResult> {
    return c.query(`SELECT 1 FROM listas_valores_unicos WHERE lista = $1 AND LOWER(nombre) = LOWER($2)`, [
      lista,
      nombre,
    ]);
  }

  insertar(c: PoolClient, lista: string | null, nombre: string | null): Promise<QueryResult> {
    return c.query(`INSERT INTO listas_valores_unicos (lista, nombre) VALUES ($1, $2) RETURNING id::int AS id`, [
      lista,
      nombre,
    ]);
  }

  porId(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT lista, nombre, sistema FROM listas_valores_unicos WHERE id = $1`, [id]);
  }

  buscarOtroPorNombre(
    c: PoolClient,
    lista: unknown,
    nombre: string | null,
    idExcluido: number | null,
  ): Promise<QueryResult> {
    return c.query(`SELECT 1 FROM listas_valores_unicos WHERE lista = $1 AND LOWER(nombre) = LOWER($2) AND id <> $3`, [
      lista,
      nombre,
      idExcluido,
    ]);
  }

  renombrar(c: PoolClient, nombre: string | null, id: number | null): Promise<QueryResult> {
    return c.query(`UPDATE listas_valores_unicos SET nombre = $1 WHERE id = $2`, [nombre, id]);
  }

  estadoDeSistema(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT sistema, activo FROM listas_valores_unicos WHERE id = $1`, [id]);
  }

  alternarActivo(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`UPDATE listas_valores_unicos SET activo = NOT activo WHERE id = $1`, [id]);
  }

  nombreDeValor(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT nombre FROM listas_valores_unicos WHERE id = $1`, [id]);
  }
}
