import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { DatabaseService } from '@/database/database.service';
import { Fila } from '@/database/fila';

const COLUMNAS_DOCUMENTO = `d.id::int AS id, d.direccion, to_char(d.fecha, 'YYYY-MM-DD') AS fecha, to_char(d.hora, 'HH24:MI') AS hora,
  d.ubicacion, d.destinatario, d.remitente, d.recibido_por_id::int AS "recibidoPorId", pr.nombre AS "recibidoPor",
  d.dirigido_a_id::int AS "dirigidoAId", pd.nombre AS "dirigidoA",
  ur.nombre AS "registradoPor"`;
const DESDE_DOCUMENTO = `FROM rec_documento d
  LEFT JOIN personal pr ON pr.id = d.recibido_por_id
  LEFT JOIN personal pd ON pd.id = d.dirigido_a_id
  LEFT JOIN usuario ur ON ur.id = d.registrado_por`;

export interface BusquedaDocumentos {
  desde: string;
  hasta: string;
  direccion?: string;
  q?: string;
  porPagina: number;
  pagina: number;
}

export interface NuevoDocumento {
  direccion: string;
  fecha: string;
  hora: string;
  ubicacion: string | null;
  destinatario: string | null;
  remitente: string | null;
  recibidoPorId: number | null;
  dirigidoAId: number | null;
}

@Injectable()
export class DocumentosRepository {
  constructor(private readonly db: DatabaseService) {}

  async buscar(f: BusquedaDocumentos): Promise<{ cuenta: Fila; filas: Fila[] }> {
    const params: unknown[] = [f.desde, f.hasta];
    const donde = ['d.fecha BETWEEN $1 AND $2'];
    if (f.direccion === 'recibido' || f.direccion === 'enviado') {
      params.push(f.direccion);
      donde.push(`d.direccion = $${params.length}`);
    }
    const q = f.q?.trim();
    if (q) {
      params.push(`%${q.slice(0, 80)}%`);
      const i = params.length;
      donde.push(
        `(d.ubicacion ILIKE $${i} OR d.destinatario ILIKE $${i} OR d.remitente ILIKE $${i} OR pr.nombre ILIKE $${i} OR pd.nombre ILIKE $${i})`,
      );
    }
    const where = donde.join(' AND ');
    const [cuenta, filas] = await Promise.all([
      this.db.query(
        `SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE d.direccion = 'recibido')::int AS recibidos, COUNT(*) FILTER (WHERE d.direccion = 'enviado')::int AS enviados
           ${DESDE_DOCUMENTO} WHERE ${where}`,
        params,
      ),
      this.db.query(
        `SELECT ${COLUMNAS_DOCUMENTO} ${DESDE_DOCUMENTO} WHERE ${where} ORDER BY d.fecha DESC, d.hora DESC, d.id DESC LIMIT ${f.porPagina} OFFSET ${(f.pagina - 1) * f.porPagina}`,
        params,
      ),
    ]);
    return { cuenta: cuenta.rows[0], filas: filas.rows };
  }

  async delPeriodo(desde: string | null, hasta: string | null, tope: number | null): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT ${COLUMNAS_DOCUMENTO}, (SELECT COUNT(*)::int FROM rec_documento_adjunto a WHERE a.documento_id = d.id) AS archivos ${DESDE_DOCUMENTO} WHERE d.fecha BETWEEN $1 AND $2 ORDER BY d.fecha DESC, d.hora DESC, d.id DESC LIMIT ${tope}`,
      [desde, hasta],
    );
    return r.rows;
  }

  async ultimos(limite: number | null): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT ${COLUMNAS_DOCUMENTO} ${DESDE_DOCUMENTO} ORDER BY d.fecha DESC, d.hora DESC, d.id DESC LIMIT ${limite}`,
    );
    return r.rows;
  }

  async serieDiaria(desde: string | null, hasta: string | null): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT to_char(fecha, 'YYYY-MM-DD') AS fecha, COUNT(*) FILTER (WHERE direccion = 'recibido')::int AS recibidos, COUNT(*) FILTER (WHERE direccion = 'enviado')::int AS enviados
             FROM rec_documento WHERE fecha BETWEEN $1 AND $2 GROUP BY fecha`,
      [desde, hasta],
    );
    return r.rows;
  }

  async personalActivo(): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT p.id::int AS id, p.nombre FROM personal p WHERE p.estado = 'ACTIVO' AND p.tipo <> 'FAMILIA' ORDER BY lower(p.nombre)`,
    );
    return r.rows;
  }

  async adjuntosDe(ids: number[]): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT documento_id::int AS doc, url FROM rec_documento_adjunto WHERE documento_id = ANY($1::bigint[]) ORDER BY id`,
      [ids],
    );
    return r.rows;
  }

  async contarAdjuntos(ids: number[]): Promise<Map<number, number>> {
    const mapa = new Map<number, number>();
    if (!ids.length) return mapa;
    const r = await this.db.query(
      `SELECT documento_id::int AS doc, COUNT(*)::int AS n FROM rec_documento_adjunto WHERE documento_id = ANY($1::bigint[]) GROUP BY documento_id`,
      [ids],
    );
    for (const x of r.rows) mapa.set(x.doc, x.n);
    return mapa;
  }

  async existe(id: number): Promise<boolean> {
    const r = await this.db.query(`SELECT 1 FROM rec_documento WHERE id = $1`, [id]);
    return !!r.rows[0];
  }

  async existePersonal(c: PoolClient, id: number | null): Promise<boolean> {
    const r = await c.query(`SELECT 1 FROM personal WHERE id = $1`, [id]);
    return !!r.rows[0];
  }

  async insertar(c: PoolClient, v: NuevoDocumento, usuarioId: number | null): Promise<number> {
    const r = await c.query(
      `INSERT INTO rec_documento (direccion, fecha, hora, ubicacion, destinatario, remitente, recibido_por_id, dirigido_a_id, registrado_por)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id::int AS id`,
      [
        v.direccion,
        v.fecha,
        v.hora,
        v.ubicacion,
        v.destinatario,
        v.remitente,
        v.recibidoPorId,
        v.dirigidoAId,
        usuarioId,
      ],
    );
    return r.rows[0].id;
  }

  async insertarAdjunto(c: PoolClient, documentoId: number | null, url: string | null): Promise<void> {
    await c.query(`INSERT INTO rec_documento_adjunto (documento_id, url) VALUES ($1, $2)`, [documentoId, url]);
  }
}
