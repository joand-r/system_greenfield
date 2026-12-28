import { Injectable } from '@nestjs/common';
import type { PoolClient, QueryResult } from 'pg';

@Injectable()
export class InventarioRepository {
  lugarDeDeposito(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT lugar_id::int AS l FROM prop_deposito WHERE id = $1`, [id]);
  }

  stockDe(c: PoolClient, depositoId: number | null, itemId: number | null): Promise<QueryResult> {
    return c.query(
      `SELECT COALESCE(SUM(cantidad), 0)::float8 AS n FROM prop_stock WHERE deposito_id = $1 AND item_id = $2`,
      [depositoId, itemId],
    );
  }

  nombreDeItem(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT nombre FROM prop_item WHERE id = $1`, [id]);
  }

  actualizarDeposito(
    c: PoolClient,
    nombre: string | null,
    tipoId: number | null,
    responsableId: number | null,
    capacidadL: number | null,
    activo: boolean,
    id: number | null,
  ): Promise<QueryResult> {
    return c.query(
      `UPDATE prop_deposito SET nombre = $1, tipo_id = $2, responsable_id = $3, capacidad_l = $4, activo = $5 WHERE id = $6`,
      [nombre, tipoId, responsableId, capacidadL, activo, id],
    );
  }

  siguienteNumeroDeDeposito(c: PoolClient, lugarId: number | null): Promise<QueryResult> {
    return c.query(
      `SELECT COALESCE(MAX(NULLIF(regexp_replace(codigo, '\\D', '', 'g'), '')::int), 0) + 1 AS n FROM prop_deposito WHERE lugar_id = $1`,
      [lugarId],
    );
  }

  insertarDeposito(
    c: PoolClient,
    lugarId: number | null,
    codigo: string | null,
    nombre: string | null,
    tipoId: number | null,
    responsableId: number | null,
    capacidadL: number | null,
    activo: boolean,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO prop_deposito (lugar_id, codigo, nombre, tipo_id, responsable_id, capacidad_l, activo) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id::int AS id`,
      [lugarId, codigo, nombre, tipoId, responsableId, capacidadL, activo],
    );
  }

  buscarItemPorNombre(c: PoolClient, nombre: string | null, idExcluido: number | null): Promise<QueryResult> {
    return c.query(`SELECT 1 FROM prop_item WHERE LOWER(nombre) = LOWER($1) AND ($2::bigint IS NULL OR id <> $2)`, [
      nombre,
      idExcluido,
    ]);
  }

  itemExiste(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT 1 FROM prop_item WHERE id = $1`, [id]);
  }

  actualizarItem(
    c: PoolClient,
    nombre: string | null,
    clase: 'herramienta' | 'consumible',
    categoriaId: number | null,
    unidadId: number | null,
    stockMinimo: number | null,
    depositoHabitualId: number | null,
    ubicacion: string | null,
    descripcion: string | null,
    fotoUrl: string | null,
    activo: boolean,
    id: number | null,
  ): Promise<QueryResult> {
    return c.query(
      `UPDATE prop_item SET nombre=$1, clase=$2, categoria_id=$3, unidad_id=$4, stock_minimo=$5, deposito_habitual_id=$6, ubicacion=$7, descripcion=$8, foto_url=$9, activo=$10 WHERE id=$11`,
      [
        nombre,
        clase,
        categoriaId,
        unidadId,
        stockMinimo,
        depositoHabitualId,
        ubicacion,
        descripcion,
        fotoUrl,
        activo,
        id,
      ],
    );
  }

  siguienteNumeroDeItem(c: PoolClient): Promise<QueryResult> {
    return c.query(
      `SELECT COALESCE(MAX(NULLIF(regexp_replace(codigo, '\\D', '', 'g'), '')::int), 0) + 1 AS n FROM prop_item`,
    );
  }

  insertarItem(
    c: PoolClient,
    codigo: string | null,
    nombre: string | null,
    clase: 'herramienta' | 'consumible',
    categoriaId: number | null,
    unidadId: number | null,
    stockMinimo: number | null,
    depositoHabitualId: number | null,
    ubicacion: string | null,
    descripcion: string | null,
    fotoUrl: string | null,
    activo: boolean,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO prop_item (codigo, nombre, clase, categoria_id, unidad_id, stock_minimo, deposito_habitual_id, ubicacion, descripcion, foto_url, activo)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id::int AS id`,
      [
        codigo,
        nombre,
        clase,
        categoriaId,
        unidadId,
        stockMinimo,
        depositoHabitualId,
        ubicacion,
        descripcion,
        fotoUrl,
        activo,
      ],
    );
  }

  quitarEnvaseDeItem(c: PoolClient, itemId: number | null): Promise<QueryResult> {
    return c.query(`DELETE FROM prop_item_envase WHERE item_id = $1`, [itemId]);
  }

  insertarEnvaseDeItem(
    c: PoolClient,
    itemId: number | null,
    unidadCompraId: number | null,
    contenido: number | null,
    seguirEnvases: boolean,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO prop_item_envase (item_id, unidad_compra_id, contenido, seguir_envases) VALUES ($1,$2,$3,$4)`,
      [itemId, unidadCompraId, contenido, seguirEnvases],
    );
  }

  quitarCompatibilidadPorClase(c: PoolClient, itemId: number | null): Promise<QueryResult> {
    return c.query(`DELETE FROM prop_item_compat_clase WHERE item_id = $1`, [itemId]);
  }

  quitarCompatibilidadPorEquipo(c: PoolClient, itemId: number | null): Promise<QueryResult> {
    return c.query(`DELETE FROM prop_item_compat_equipo WHERE item_id = $1`, [itemId]);
  }

  insertarCompatibilidadPorClase(c: PoolClient, itemId: number | null, claseId: number | null): Promise<QueryResult> {
    return c.query(`INSERT INTO prop_item_compat_clase (item_id, clase_id) VALUES ($1, $2)`, [itemId, claseId]);
  }

  insertarCompatibilidadPorEquipo(c: PoolClient, itemId: number | null, equipoId: number | null): Promise<QueryResult> {
    return c.query(`INSERT INTO prop_item_compat_equipo (item_id, equipo_id) VALUES ($1, $2)`, [itemId, equipoId]);
  }

  insertarEntrada(
    c: PoolClient,
    depositoId: number | null,
    proveedorId: number | null,
    fecha: string | null,
    nroDocumento: string | null,
    condicion: 'credito' | 'contado',
    pagada: boolean,
    vence: string | null,
    registradoPor: number | null,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO prop_entrada (deposito_id, proveedor_id, fecha, nro_documento, condicion, pagada, vence, registrado_por)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id::int AS id`,
      [depositoId, proveedorId, fecha, nroDocumento, condicion, pagada, vence, registradoPor],
    );
  }

  insertarLineaDeEntrada(
    c: PoolClient,
    entradaId: unknown,
    itemId: number | null,
    cantidad: number | null,
    costoUnit: number | null,
  ): Promise<QueryResult> {
    return c.query(`INSERT INTO prop_entrada_item (entrada_id, item_id, cantidad, costo_unit) VALUES ($1,$2,$3,$4)`, [
      entradaId,
      itemId,
      cantidad,
      costoUnit,
    ]);
  }

  depositoDeEntrada(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT deposito_id::int AS d FROM prop_entrada WHERE id = $1`, [id]);
  }

  marcarEntradaPagada(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`UPDATE prop_entrada SET pagada = TRUE WHERE id = $1`, [id]);
  }

  insertarSalida(
    c: PoolClient,
    depositoId: number | null,
    fecha: string | null,
    responsableId: number | null,
    entregadoA: string | null,
    personaId: number | null,
    destino: 'equipo' | 'campamento' | null,
    nota: string | null,
    equipoId: number | null,
    loteId: number | null,
    labor: string | null,
    registradoPor: number | null,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO prop_salida (deposito_id, fecha, responsable_id, entregado_a, persona_id, destino, nota, equipo_id, lote_id, labor, registrado_por)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id::int AS id`,
      [depositoId, fecha, responsableId, entregadoA, personaId, destino, nota, equipoId, loteId, labor, registradoPor],
    );
  }

  insertarLineaDeSalida(
    c: PoolClient,
    salidaId: unknown,
    itemId: number | null,
    cantidad: number | null,
  ): Promise<QueryResult> {
    return c.query(`INSERT INTO prop_salida_item (salida_id, item_id, cantidad) VALUES ($1,$2,$3)`, [
      salidaId,
      itemId,
      cantidad,
    ]);
  }

  depositoYEstadoDeSalida(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT deposito_id::int AS d, estado FROM prop_salida WHERE id = $1`, [id]);
  }

  anularSalida(c: PoolClient, motivo: string | null, id: number | null): Promise<QueryResult> {
    return c.query(`UPDATE prop_salida SET estado = 'anulada', motivo_anulacion = $1 WHERE id = $2`, [motivo, id]);
  }

  cantidadYDevueltoDeLinea(c: PoolClient, salidaId: number | null, itemId: number | null): Promise<QueryResult> {
    return c.query(
      `SELECT cantidad::float8 AS c, devuelto::float8 AS dv FROM prop_salida_item WHERE salida_id = $1 AND item_id = $2`,
      [salidaId, itemId],
    );
  }

  sumarDevuelto(
    c: PoolClient,
    cantidad: number | null,
    salidaId: number | null,
    itemId: number | null,
  ): Promise<QueryResult> {
    return c.query(`UPDATE prop_salida_item SET devuelto = devuelto + $1 WHERE salida_id = $2 AND item_id = $3`, [
      cantidad,
      salidaId,
      itemId,
    ]);
  }

  insertarTraspaso(
    c: PoolClient,
    origenId: number | null,
    destinoId: number | null,
    fecha: string | null,
    nota: string | null,
    registradoPor: number | null,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO prop_traspaso (origen_id, destino_id, fecha, nota, registrado_por) VALUES ($1,$2,$3,$4,$5) RETURNING id::int AS id`,
      [origenId, destinoId, fecha, nota, registradoPor],
    );
  }

  insertarLineaDeTraspaso(
    c: PoolClient,
    traspasoId: unknown,
    itemId: number | null,
    cantidad: number | null,
  ): Promise<QueryResult> {
    return c.query(`INSERT INTO prop_traspaso_item (traspaso_id, item_id, cantidad) VALUES ($1,$2,$3)`, [
      traspasoId,
      itemId,
      cantidad,
    ]);
  }

  insertarAjuste(
    c: PoolClient,
    depositoId: number | null,
    itemId: number | null,
    fecha: string | null,
    cantidad: number | null,
    motivoId: number | null,
    nota: string | null,
    conteoId: number | null,
    registradoPor: number | null,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO prop_ajuste (deposito_id, item_id, fecha, cantidad, motivo_id, nota, conteo_id, registrado_por) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id::int AS id`,
      [depositoId, itemId, fecha, cantidad, motivoId, nota, conteoId, registradoPor],
    );
  }

  claseDeItem(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT clase FROM prop_item WHERE id = $1`, [id]);
  }

  insertarIncidente(
    c: PoolClient,
    itemId: number | null,
    depositoId: number | null,
    fecha: string | null,
    tipo: string | null,
    cantidad: number | null,
    costo: number | null,
    descripcion: string | null,
    ajusteId: number | null,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO prop_incidente (item_id, deposito_id, fecha, tipo, cantidad, costo, descripcion, ajuste_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id::int AS id`,
      [itemId, depositoId, fecha, tipo, cantidad, costo, descripcion, ajusteId],
    );
  }

  conteoAbiertoDeDeposito(c: PoolClient, depositoId: number | null): Promise<QueryResult> {
    return c.query(`SELECT 1 FROM prop_conteo WHERE deposito_id = $1 AND estado = 'abierta'`, [depositoId]);
  }

  insertarConteo(
    c: PoolClient,
    depositoId: number | null,
    fecha: string | null,
    registradoPor: number | null,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO prop_conteo (deposito_id, fecha, registrado_por) VALUES ($1, $2, $3) RETURNING id::int AS id`,
      [depositoId, fecha, registradoPor],
    );
  }

  cargarItemsDeConteo(c: PoolClient, conteoId: unknown, depositoId: number | null): Promise<QueryResult> {
    return c.query(
      `INSERT INTO prop_conteo_item (conteo_id, item_id, sistema)
         SELECT $1, i.id, COALESCE(s.cantidad, 0)
           FROM prop_item i LEFT JOIN prop_stock s ON s.item_id = i.id AND s.deposito_id = $2
          WHERE i.activo AND (COALESCE(s.cantidad, 0) <> 0 OR i.deposito_habitual_id = $2)`,
      [conteoId, depositoId],
    );
  }

  depositoYEstadoDeConteo(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT deposito_id::int AS d, estado FROM prop_conteo WHERE id = $1`, [id]);
  }

  contadoDeLinea(c: PoolClient, conteoId: number | null, itemId: number | null): Promise<QueryResult> {
    return c.query(`SELECT contado::float8 AS c FROM prop_conteo_item WHERE conteo_id = $1 AND item_id = $2`, [
      conteoId,
      itemId,
    ]);
  }

  anotarContado(
    c: PoolClient,
    contado: number | null,
    conteoId: number | null,
    itemId: number | null,
  ): Promise<QueryResult> {
    return c.query(`UPDATE prop_conteo_item SET contado = $1 WHERE conteo_id = $2 AND item_id = $3`, [
      contado,
      conteoId,
      itemId,
    ]);
  }

  lineasDeConteo(c: PoolClient, conteoId: number | null): Promise<QueryResult> {
    return c.query(
      `SELECT item_id::int AS item, sistema::float8 AS sistema, contado::float8 AS contado FROM prop_conteo_item WHERE conteo_id = $1`,
      [conteoId],
    );
  }

  cerrarConteo(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`UPDATE prop_conteo SET estado = 'cerrada' WHERE id = $1`, [id]);
  }
}
