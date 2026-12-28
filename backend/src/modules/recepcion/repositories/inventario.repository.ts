import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { DatabaseService } from '@/database/database.service';
import { Fila } from '@/database/fila';

const ITEM = `i.id::int AS id, i.codigo, i.nombre, i.categoria, i.unidad, i.stock_minimo::float AS "stockMinimo", i.activo, COALESCE(s.stock, 0)::float AS stock
  FROM rec_item i LEFT JOIN rec_stock s ON s.item_id = i.id`;

export interface BusquedaMovimientos {
  desde: string;
  hasta: string;
  q?: string;
  estado?: string;
  porPagina: number;
  pagina: number;
}

export interface DatosItem {
  nombre: string;
  categoria: string | null;
  unidad: string;
  stockMinimo: number;
}

export interface LineaMovimiento {
  itemId: number;
  cantidad: number;
}

@Injectable()
export class RecInventarioRepository {
  constructor(private readonly db: DatabaseService) {}

  async items(): Promise<Fila[]> {
    const r = await this.db.query(`SELECT ${ITEM} ORDER BY i.activo DESC, lower(i.nombre)`);
    return r.rows;
  }

  async itemsActivos(): Promise<Fila[]> {
    const r = await this.db.query(`SELECT ${ITEM} WHERE i.activo ORDER BY lower(i.nombre)`);
    return r.rows;
  }

  async contactosActivos(): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT id::int AS id, nombre, empresa FROM rec_contacto WHERE activo ORDER BY lower(nombre)`,
    );
    return r.rows;
  }

  async personalActivo(): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT id::int AS id, nombre FROM personal WHERE estado = 'ACTIVO' AND tipo <> 'FAMILIA' ORDER BY lower(nombre)`,
    );
    return r.rows;
  }

  async categorias(): Promise<Fila[]> {
    const r = await this.db.query(
      `SELECT DISTINCT categoria FROM rec_item WHERE categoria IS NOT NULL ORDER BY categoria`,
    );
    return r.rows;
  }

  async unidadesUsadas(): Promise<Fila[]> {
    const r = await this.db.query(`SELECT unidad FROM rec_item GROUP BY unidad ORDER BY COUNT(*) DESC, unidad`);
    return r.rows;
  }

  async movimientos(tipo: 'entrada' | 'salida', f: BusquedaMovimientos): Promise<{ cuenta: Fila; filas: Fila[] }> {
    const e = tipo === 'entrada';
    const params: unknown[] = [f.desde, f.hasta];
    const donde = ['m.fecha BETWEEN $1 AND $2'];
    if (f.estado === 'vigente') donde.push(e ? 'NOT m.anulada' : 'NOT m.anulada');
    if (f.estado === 'anulada') donde.push('m.anulada');
    const q = f.q?.trim();
    if (q) {
      params.push(`%${q.slice(0, 80)}%`);
      const i = params.length;
      donde.push(
        e
          ? `(m.numero ILIKE $${i} OR m.referencia ILIKE $${i} OR c.nombre ILIKE $${i} OR EXISTS (SELECT 1 FROM rec_entrada_item x JOIN rec_item it ON it.id = x.item_id WHERE x.entrada_id = m.id AND it.nombre ILIKE $${i}))`
          : `(m.numero ILIKE $${i} OR m.motivo ILIKE $${i} OR p.nombre ILIKE $${i} OR EXISTS (SELECT 1 FROM rec_salida_item x JOIN rec_item it ON it.id = x.item_id WHERE x.salida_id = m.id AND it.nombre ILIKE $${i}))`,
      );
    }
    const where = donde.join(' AND ');
    const tabla = e ? 'rec_entrada' : 'rec_salida';
    const detalle = e ? 'rec_entrada_item' : 'rec_salida_item';
    const fk = e ? 'entrada_id' : 'salida_id';
    const union = e ? 'LEFT JOIN rec_contacto c ON c.id = m.contacto_id' : 'JOIN personal p ON p.id = m.personal_id';
    const quien = e
      ? `m.contacto_id::int AS "contactoId", c.nombre AS contacto, m.referencia, m.nota`
      : `m.personal_id::int AS "personalId", p.nombre AS "entregadoA", m.motivo`;
    const [cuenta, filas] = await Promise.all([
      this.db.query(
        `SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE m.anulada)::int AS anuladas FROM ${tabla} m ${union} WHERE ${where}`,
        params,
      ),
      this.db.query(
        `SELECT m.id::int AS id, m.numero, to_char(m.fecha, 'YYYY-MM-DD') AS fecha, ${quien}, m.anulada, m.motivo_anulacion AS "motivoAnulacion",
                ur.nombre AS "registradoPor", ua.nombre AS "anuladaPor",
                COALESCE((SELECT json_agg(json_build_object('itemId', x.item_id::int, 'codigo', it.codigo, 'item', it.nombre, 'unidad', it.unidad, 'cantidad', x.cantidad::float) ORDER BY it.nombre)
                            FROM ${detalle} x JOIN rec_item it ON it.id = x.item_id WHERE x.${fk} = m.id), '[]'::json) AS lineas
           FROM ${tabla} m ${union} LEFT JOIN usuario ur ON ur.id = m.registrado_por LEFT JOIN usuario ua ON ua.id = m.anulada_por
          WHERE ${where} ORDER BY m.fecha DESC, m.id DESC LIMIT ${f.porPagina} OFFSET ${(f.pagina - 1) * f.porPagina}`,
        params,
      ),
    ]);
    return { cuenta: cuenta.rows[0], filas: filas.rows };
  }

  async buscarItem(id: number | null): Promise<Fila | undefined> {
    const r = await this.db.query(
      `SELECT i.id::int AS id, i.nombre, i.categoria, i.unidad, i.stock_minimo::float AS "stockMinimo", i.activo FROM rec_item i WHERE i.id = $1`,
      [id],
    );
    return r.rows[0];
  }

  async insertarItem(v: DatosItem, usuarioId: number | null): Promise<number> {
    const r = await this.db.query(
      `INSERT INTO rec_item (nombre, categoria, unidad, stock_minimo, creado_por) VALUES ($1, $2, $3, $4, $5) RETURNING id::int AS id`,
      [v.nombre, v.categoria, v.unidad, v.stockMinimo, usuarioId],
    );
    return r.rows[0].id;
  }

  async actualizarItem(id: number | null, v: DatosItem): Promise<void> {
    await this.db.query(
      `UPDATE rec_item SET nombre = $2, categoria = $3, unidad = $4, stock_minimo = $5, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [id, v.nombre, v.categoria, v.unidad, v.stockMinimo],
    );
  }

  async cambiarActivoItem(id: number | null, activo: boolean): Promise<void> {
    await this.db.query(`UPDATE rec_item SET activo = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1`, [id, activo]);
  }

  async existe(c: PoolClient, tabla: 'rec_contacto', id: number | null): Promise<boolean> {
    const r = await c.query(`SELECT 1 FROM ${tabla} WHERE id = $1`, [id]);
    return !!r.rows[0];
  }

  async itemsPorId(c: PoolClient, ids: number[]): Promise<Fila[]> {
    const r = await c.query(`SELECT id::int AS id, nombre, activo FROM rec_item WHERE id = ANY($1::bigint[])`, [ids]);
    return r.rows;
  }

  async stockDe(c: PoolClient, itemIds: number[]): Promise<Fila[]> {
    const r = await c.query(
      `SELECT s.item_id::int AS id, s.stock::float AS stock, it.nombre, it.unidad FROM rec_stock s JOIN rec_item it ON it.id = s.item_id WHERE s.item_id = ANY($1::bigint[])`,
      [itemIds],
    );
    return r.rows;
  }

  async insertarEntrada(
    c: PoolClient,
    fecha: string | null,
    contactoId: number | null,
    referencia: string | null,
    nota: string | null,
    usuarioId: number | null,
  ): Promise<{ id: number; numero: string }> {
    const r = await c.query(
      `INSERT INTO rec_entrada (fecha, contacto_id, referencia, nota, registrado_por) VALUES ($1, $2, $3, $4, $5) RETURNING id::int AS id, numero`,
      [fecha, contactoId, referencia, nota, usuarioId],
    );
    return r.rows[0];
  }

  async insertarLineaEntrada(c: PoolClient, entradaId: number | null, l: LineaMovimiento): Promise<void> {
    await c.query(`INSERT INTO rec_entrada_item (entrada_id, item_id, cantidad) VALUES ($1, $2, $3)`, [
      entradaId,
      l.itemId,
      l.cantidad,
    ]);
  }

  async personalExiste(c: PoolClient, id: number | null): Promise<{ estado: string } | undefined> {
    const r = await c.query(`SELECT estado FROM personal WHERE id = $1`, [id]);
    return r.rows[0];
  }

  async insertarSalida(
    c: PoolClient,
    fecha: string | null,
    personalId: number | null,
    motivo: string | null,
    usuarioId: number | null,
  ): Promise<{ id: number; numero: string }> {
    const r = await c.query(
      `INSERT INTO rec_salida (fecha, personal_id, motivo, registrado_por) VALUES ($1, $2, $3, $4) RETURNING id::int AS id, numero`,
      [fecha, personalId, motivo, usuarioId],
    );
    return r.rows[0];
  }

  async insertarLineaSalida(c: PoolClient, salidaId: number | null, l: LineaMovimiento): Promise<void> {
    await c.query(`INSERT INTO rec_salida_item (salida_id, item_id, cantidad) VALUES ($1, $2, $3)`, [
      salidaId,
      l.itemId,
      l.cantidad,
    ]);
  }

  async bloquearEntrada(c: PoolClient, id: number | null): Promise<Fila | undefined> {
    const r = await c.query(`SELECT numero, anulada FROM rec_entrada WHERE id = $1 FOR UPDATE`, [id]);
    return r.rows[0];
  }

  async itemSinStockParaAnular(c: PoolClient, entradaId: number | null): Promise<string | undefined> {
    const r = await c.query(
      `SELECT it.nombre FROM rec_entrada_item ei JOIN rec_item it ON it.id = ei.item_id JOIN rec_stock s ON s.item_id = ei.item_id WHERE ei.entrada_id = $1 AND s.stock < ei.cantidad ORDER BY it.nombre LIMIT 1`,
      [entradaId],
    );
    return r.rows[0]?.nombre;
  }

  async anularEntrada(
    c: PoolClient,
    id: number | null,
    motivo: string | null,
    usuarioId: number | null,
  ): Promise<void> {
    await c.query(
      `UPDATE rec_entrada SET anulada = TRUE, motivo_anulacion = $2, anulada_por = $3, anulada_en = CURRENT_TIMESTAMP WHERE id = $1`,
      [id, motivo, usuarioId],
    );
  }

  async bloquearSalida(c: PoolClient, id: number | null): Promise<Fila | undefined> {
    const r = await c.query(`SELECT numero, anulada FROM rec_salida WHERE id = $1 FOR UPDATE`, [id]);
    return r.rows[0];
  }

  async anularSalida(c: PoolClient, id: number | null, motivo: string | null, usuarioId: number | null): Promise<void> {
    await c.query(
      `UPDATE rec_salida SET anulada = TRUE, motivo_anulacion = $2, anulada_por = $3, anulada_en = CURRENT_TIMESTAMP WHERE id = $1`,
      [id, motivo, usuarioId],
    );
  }
}
