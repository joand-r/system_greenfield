import { Injectable } from '@nestjs/common';
import type { PoolClient, QueryResult } from 'pg';

@Injectable()
export class EquiposRepository {
  lugarDeEquipo(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT lugar_id::int AS l FROM prop_equipo WHERE id = $1`, [id]);
  }

  lecturaActual(c: PoolClient, equipoId: number | null): Promise<QueryResult> {
    return c.query(
      `SELECT GREATEST(
                q.lectura_inicial,
                COALESCE((SELECT MAX(lectura_final) FROM prop_bitacora_equipo WHERE equipo_id = q.id), 0),
                COALESCE((SELECT MAX(lectura) FROM prop_carga_combustible WHERE equipo_id = q.id), 0),
                COALESCE((SELECT MAX(lectura) FROM prop_mantenimiento WHERE equipo_id = q.id), 0))::float8 AS n
         FROM prop_equipo q WHERE q.id = $1`,
      [equipoId],
    );
  }

  buscarEquipoPorCodigo(c: PoolClient, codigo: string | null, idExcluido: number | null): Promise<QueryResult> {
    return c.query(`SELECT 1 FROM prop_equipo WHERE UPPER(codigo) = $1 AND ($2::bigint IS NULL OR id <> $2)`, [
      codigo,
      idExcluido,
    ]);
  }

  activoEsMaquinaria(c: PoolClient, activoId: number | null): Promise<QueryResult> {
    return c.query(`SELECT 1 FROM activo WHERE id = $1 AND tipo_activo IN ('MAQUINARIA', 'VEHICULO')`, [activoId]);
  }

  equipoDeActivo(c: PoolClient, activoId: number | null): Promise<QueryResult> {
    return c.query(`SELECT 1 FROM prop_equipo WHERE activo_id = $1`, [activoId]);
  }

  insertarEquipo(
    c: PoolClient,
    activoId: number | null,
    lugarId: number | null,
    codigo: string | null,
    claseId: number | null,
    tipoMedidor: 'km' | 'horas',
    lecturaInicial: number | null,
    combustibleItemId: number | null,
    consumoRef: number | null,
    responsableId: number | null,
    nroMotor: string | null,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO prop_equipo (activo_id, lugar_id, codigo, clase_id, tipo_medidor, lectura_inicial, combustible_item_id, consumo_ref, responsable_id, nro_motor)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id::int AS id`,
      [
        activoId,
        lugarId,
        codigo,
        claseId,
        tipoMedidor,
        lecturaInicial,
        combustibleItemId,
        consumoRef,
        responsableId,
        nroMotor,
      ],
    );
  }

  actualizarEquipo(
    c: PoolClient,
    lugarId: number | null,
    claseId: number | null,
    tipoMedidor: 'km' | 'horas',
    lecturaInicial: number | null,
    combustibleItemId: number | null,
    consumoRef: number | null,
    responsableId: number | null,
    id: number | null,
    codigo: string | null,
    cambiaNroMotor: boolean,
    nroMotor: string | null,
  ): Promise<QueryResult> {
    return c.query(
      `UPDATE prop_equipo SET lugar_id=$1, clase_id=$2, tipo_medidor=$3, lectura_inicial=$4, combustible_item_id=$5, consumo_ref=$6, responsable_id=$7, codigo=COALESCE($9, codigo), nro_motor = CASE WHEN $10::boolean THEN $11 ELSE nro_motor END WHERE id=$8`,
      [
        lugarId,
        claseId,
        tipoMedidor,
        lecturaInicial,
        combustibleItemId,
        consumoRef,
        responsableId,
        id,
        codigo,
        cambiaNroMotor,
        nroMotor,
      ],
    );
  }

  cambiarEstado(c: PoolClient, estado: string | null, id: number | null): Promise<QueryResult> {
    return c.query(`UPDATE prop_equipo SET estado = $1 WHERE id = $2`, [estado, id]);
  }

  insertarBitacora(
    c: PoolClient,
    equipoId: number | null,
    fecha: string | null,
    operadorId: number | null,
    origen: string | null,
    destino: string | null,
    loteId: number | null,
    labor: string | null,
    lecturaInicial: number | null,
    lecturaFinal: number | null,
    nota: string | null,
    registradoPor: number | null,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO prop_bitacora_equipo (equipo_id, fecha, operador_id, origen, destino, lote_id, labor, lectura_inicial, lectura_final, nota, registrado_por)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id::int AS id`,
      [equipoId, fecha, operadorId, origen, destino, loteId, labor, lecturaInicial, lecturaFinal, nota, registradoPor],
    );
  }

  equipoDeTarea(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT equipo_id::int AS e FROM prop_plan_tarea WHERE id = $1`, [id]);
  }

  actualizarTarea(
    c: PoolClient,
    nombre: string | null,
    cadaValor: number | null,
    cadaDias: number | null,
    ultimaFecha: string | null,
    ultimaLectura: number | null,
    activo: boolean,
    id: number | null,
  ): Promise<QueryResult> {
    return c.query(
      `UPDATE prop_plan_tarea SET nombre=$1, cada_valor=$2, cada_dias=$3, ultima_fecha=$4, ultima_lectura=$5, activo=$6 WHERE id=$7`,
      [nombre, cadaValor, cadaDias, ultimaFecha, ultimaLectura, activo, id],
    );
  }

  insertarTarea(
    c: PoolClient,
    equipoId: number | null,
    nombre: string | null,
    cadaValor: number | null,
    cadaDias: number | null,
    ultimaFecha: string | null,
    ultimaLectura: number | null,
    activo: boolean,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO prop_plan_tarea (equipo_id, nombre, cada_valor, cada_dias, ultima_fecha, ultima_lectura, activo) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id::int AS id`,
      [equipoId, nombre, cadaValor, cadaDias, ultimaFecha, ultimaLectura, activo],
    );
  }

  alternarActivoTarea(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`UPDATE prop_plan_tarea SET activo = NOT activo WHERE id = $1`, [id]);
  }

  tareaDeEquipo(c: PoolClient, tareaId: number | null, equipoId: number | null): Promise<QueryResult> {
    return c.query(`SELECT 1 FROM prop_plan_tarea WHERE id = $1 AND equipo_id = $2`, [tareaId, equipoId]);
  }

  insertarMantenimiento(
    c: PoolClient,
    equipoId: number | null,
    fecha: string | null,
    tipo: 'correctivo' | 'preventivo',
    lectura: number | null,
    tallerId: number | null,
    descripcion: string | null,
    salidaId: number | null,
    registradoPor: number | null,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO prop_mantenimiento (equipo_id, fecha, tipo, lectura, taller_id, descripcion, salida_id, registrado_por)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id::int AS id`,
      [equipoId, fecha, tipo, lectura, tallerId, descripcion, salidaId, registradoPor],
    );
  }

  insertarTareaDeMantenimiento(c: PoolClient, mantenimientoId: unknown, tareaId: number | null): Promise<QueryResult> {
    return c.query(`INSERT INTO prop_mantenimiento_tarea (mantenimiento_id, tarea_id) VALUES ($1,$2)`, [
      mantenimientoId,
      tareaId,
    ]);
  }

  estadoDeEquipo(c: PoolClient, id: number | null): Promise<QueryResult> {
    return c.query(`SELECT estado FROM prop_equipo WHERE id = $1`, [id]);
  }

  nombreDeTareaActiva(c: PoolClient, tareaId: number | null, equipoId: number | null): Promise<QueryResult> {
    return c.query(`SELECT nombre FROM prop_plan_tarea WHERE id = $1 AND equipo_id = $2 AND activo`, [
      tareaId,
      equipoId,
    ]);
  }

  depositoEsDeTipo(c: PoolClient, depositoId: number | null, tipo: 'Tanque de combustible'): Promise<QueryResult> {
    return c.query(
      `SELECT 1 FROM prop_deposito d JOIN listas_valores_unicos t ON t.id = d.tipo_id WHERE d.id = $1 AND t.nombre = $2`,
      [depositoId, tipo],
    );
  }

  insertarCarga(
    c: PoolClient,
    equipoId: number | null,
    depositoId: number | null,
    itemId: number | null,
    fecha: string | null,
    litros: number | null,
    lectura: number | null,
    tanqueLleno: boolean,
    operadorId: number | null,
    loteId: number | null,
    labor: string | null,
    registradoPor: number | null,
  ): Promise<QueryResult> {
    return c.query(
      `INSERT INTO prop_carga_combustible (equipo_id, deposito_id, item_id, fecha, litros, lectura, tanque_lleno, operador_id, lote_id, labor, registrado_por)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id::int AS id`,
      [equipoId, depositoId, itemId, fecha, litros, lectura, tanqueLleno, operadorId, loteId, labor, registradoPor],
    );
  }
}
