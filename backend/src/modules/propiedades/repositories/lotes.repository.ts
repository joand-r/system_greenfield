import { Injectable } from '@nestjs/common';
import type { PoolClient, QueryResult } from 'pg';

@Injectable()
export class LotesRepository {
  superficieDeSublotes(c: PoolClient, padreId: number | null, idExcluido: number | null): Promise<QueryResult> {
    return c.query(
      `SELECT COALESCE(SUM(superficie_ha), 0)::float8 AS s FROM lote WHERE padre_id = $1 AND ($2::bigint IS NULL OR id <> $2)`,
      [padreId, idExcluido],
    );
  }

  lugarYPadreDeLote(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT lugar_id::int AS l, padre_id::int AS padre FROM lote WHERE id = $1`, [id]);
  }

  codigoEnUsoPorOtro(
    c: PoolClient,
    lugarId: unknown,
    codigo: string | null,
    idExcluido: number | null,
  ): Promise<QueryResult> {
    return c.query(`SELECT 1 FROM lote WHERE lugar_id = $1 AND codigo = $2 AND id <> $3`, [
      lugarId,
      codigo,
      idExcluido,
    ]);
  }

  codigoYSuperficie(c: PoolClient, id: unknown): Promise<QueryResult> {
    return c.query(`SELECT codigo, superficie_ha::float8 AS s FROM lote WHERE id = $1`, [id]);
  }

  actualizarLote(
    c: PoolClient,
    codigo: string | null,
    nombre: string | null,
    superficieHa: number | null,
    usoId: number | null,
    activo: boolean,
    id: number | null,
  ): Promise<QueryResult> {
    return c.query(`UPDATE lote SET codigo=$1, nombre=$2, superficie_ha=$3, uso_id=$4, activo=$5 WHERE id=$6`, [
      codigo,
      nombre,
      superficieHa,
      usoId,
      activo,
      id,
    ]);
  }

  codigoExiste(c: PoolClient, lugarId: unknown, codigo: string | null): Promise<QueryResult> {
    return c.query(`SELECT 1 FROM lote WHERE lugar_id = $1 AND codigo = $2`, [lugarId, codigo]);
  }

  insertarLote(
    c: PoolClient,
    lugarId: number | null,
    codigo: string | null,
    nombre: string | null,
    superficieHa: number | null,
    usoId: number | null,
    activo: boolean,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO lote (lugar_id, codigo, nombre, superficie_ha, uso_id, activo) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id::int AS id`,
      [lugarId, codigo, nombre, superficieHa, usoId, activo],
    );
  }

  datosParaDividir(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(
      `SELECT lugar_id::int AS l, codigo, nombre, superficie_ha::float8 AS s, uso_id::int AS uso, padre_id::int AS padre FROM lote WHERE id = $1`,
      [id],
    );
  }

  insertarSublote(
    c: PoolClient,
    lugarId: unknown,
    codigo: string | null,
    superficieHa: number | null,
    usoId: unknown,
    padreId: number | null,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO lote (lugar_id, codigo, nombre, superficie_ha, uso_id, padre_id) VALUES ($1,$2,$2,$3,$4,$5) RETURNING id::int AS id`,
      [lugarId, codigo, superficieHa, usoId, padreId],
    );
  }

  copiarCampanasAbiertas(c: PoolClient, loteId: unknown, madreId: number | null): Promise<QueryResult> {
    return c.query(
      `INSERT INTO lote_campana (lote_id, campana_id, cultivo_id, siembra, cosecha)
           SELECT $1, lc.campana_id, lc.cultivo_id, lc.siembra, lc.cosecha FROM lote_campana lc JOIN campana c ON c.id = lc.campana_id
            WHERE lc.lote_id = $2 AND c.estado = 'abierta' ON CONFLICT (lote_id, campana_id) DO NOTHING`,
      [loteId, madreId],
    );
  }

  campanaPorNombre(c: PoolClient, nombre: string | null): Promise<QueryResult> {
    return c.query(`SELECT 1 FROM campana WHERE lower(nombre) = lower($1)`, [nombre]);
  }

  insertarCampana(
    c: PoolClient,
    nombre: string | null,
    tipo: unknown,
    inicio: string | null,
    fin: string | null,
  ): Promise<QueryResult> {
    return c.query(`INSERT INTO campana (nombre, tipo, inicio, fin) VALUES ($1,$2,$3,$4) RETURNING id::int AS id`, [
      nombre,
      tipo,
      inicio,
      fin,
    ]);
  }

  campanaExiste(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT 1 FROM campana WHERE id = $1`, [id]);
  }

  cerrarCampana(c: PoolClient, fin: string | null, id: number | null): Promise<QueryResult> {
    return c.query(`UPDATE campana SET estado = 'cerrada', fin = COALESCE(fin, $1) WHERE id = $2`, [fin, id]);
  }

  lugarDeLote(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT lugar_id::int AS l FROM lote WHERE id = $1`, [id]);
  }

  tieneSublotes(c: PoolClient, padreId: number | null): Promise<QueryResult> {
    return c.query(`SELECT 1 FROM lote WHERE padre_id = $1 LIMIT 1`, [padreId]);
  }

  loteCampanaDe(c: PoolClient, loteId: number | null, campanaId: number | null): Promise<QueryResult> {
    return c.query(`SELECT id::int AS id FROM lote_campana WHERE lote_id = $1 AND campana_id = $2`, [
      loteId,
      campanaId,
    ]);
  }

  guardarLoteCampana(
    c: PoolClient,
    loteId: number | null,
    campanaId: number | null,
    cultivoId: number | null,
    siembra: string | null,
    cosecha: string | null,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO lote_campana (lote_id, campana_id, cultivo_id, siembra, cosecha) VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (lote_id, campana_id) DO UPDATE SET cultivo_id = EXCLUDED.cultivo_id, siembra = EXCLUDED.siembra, cosecha = EXCLUDED.cosecha
         RETURNING id::int AS id`,
      [loteId, campanaId, cultivoId, siembra, cosecha],
    );
  }
}
