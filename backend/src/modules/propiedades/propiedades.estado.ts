import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { PermisosService } from '@/modules/administracion/permisos/services/permisos.service';

export interface Alcance {
  userId: number;
  /** Persona (de Personal) enlazada al usuario */
  personalId: number | null;
  veTodas: boolean;
  verCostos: boolean;
  /** Propiedades (lugares) que el usuario puede ver */
  lugarIds: number[];
}

const F = `'YYYY-MM-DD'`;

/**
 * Arma el estado completo del módulo que usan las pantallas, ya filtrado por el alcance del usuario:
 * quien tiene "Ver todas las propiedades" ve todas; el resto, solo donde su persona está designada (lugar_personal).
 * Los montos (costos) salen en 0 si el usuario no tiene el permiso `prop_costos`.
 */
@Injectable()
export class PropiedadesEstadoService {
  constructor(
    private readonly db: DatabaseService,
    private readonly permisos: PermisosService,
  ) {}

  async alcance(u: { id: number }): Promise<Alcance> {
    const [veTodas, verCostos, p] = await Promise.all([
      this.permisos.tieneAcceso(u.id, 'prop_todas'),
      this.permisos.tieneAcceso(u.id, 'prop_costos'),
      this.db.query(`SELECT personal_id::int AS p FROM usuario WHERE id = $1`, [u.id]),
    ]);
    const personalId: number | null = p.rows[0]?.p ?? null;
    const lugares = veTodas
      ? await this.db.query(`SELECT id::int AS id FROM lugar WHERE tipo = 'PROPIEDAD'`)
      : await this.db.query(
          `SELECT l.id::int AS id FROM lugar l JOIN lugar_personal lp ON lp.lugar_id = l.id WHERE l.tipo = 'PROPIEDAD' AND lp.personal_id = $1`,
          [personalId],
        );
    return { userId: u.id, personalId, veTodas: !!veTodas, verCostos: !!verCostos, lugarIds: lugares.rows.map((r: any) => r.id) };
  }

  async estado(u: { id: number }) {
    const a = await this.alcance(u);
    const L = a.lugarIds;
    const C = a.verCostos;
    const q = async (sql: string, params: any[] = [L]) => (await this.db.query(sql, params)).rows as any[];

    const [
      propiedades, personal, proveedores, talleres, activosDisponibles, listas, depositos, items, entradas, salidas, traspasos, ajustes,
      incidentes, conteos, pedidos, equipos, bitacora, planTareas, mantenimientos, cargas, lotes, campanas, lotesCampana,
    ] = await Promise.all([
      q(
        `SELECT l.id::int AS id, l.nombre, COALESCE(l.inicial, '') AS inicial,
                COALESCE((SELECT array_agg(lp.personal_id::int ORDER BY lp.personal_id) FROM lugar_personal lp WHERE lp.lugar_id = l.id), '{}'::int[]) AS "personalIds"
           FROM lugar l WHERE l.id = ANY($1) ORDER BY l.nombre`,
      ),
      q(`SELECT id::int AS id, nombre FROM personal ORDER BY nombre`, []),
      q(`SELECT id::int AS id, nombre, nit FROM proveedor ORDER BY nombre`, []),
      q(`SELECT id::int AS id, nombre, direccion FROM taller ORDER BY nombre`, []),
      q(
        `SELECT a.id::int AS id, a.codigo, a.nombre, CASE WHEN a.tipo_activo = 'VEHICULO' THEN 'VEHICULO' ELSE 'MAQUINARIA' END AS tipo,
                TRIM(COALESCE(m.nombre, '') || ' ' || COALESCE(mo.modelo, '')) AS "marcaModelo", mo.anho AS anio,
                CASE WHEN mo.placa IS NOT NULL THEN mo.placa WHEN a.serie IS NOT NULL THEN 'Serie ' || a.serie ELSE '' END AS identificador
           FROM activo a LEFT JOIN marca m ON m.id = a.marca_id LEFT JOIN motorizados mo ON mo.activo_id = a.id
          WHERE a.tipo_activo IN ('MAQUINARIA', 'VEHICULO') AND NOT EXISTS (SELECT 1 FROM prop_equipo q WHERE q.activo_id = a.id)
          ORDER BY a.codigo LIMIT 500`,
        [],
      ),
      q(`SELECT id::int AS id, lista, nombre, activo, sistema FROM listas_valores_unicos ORDER BY id`, []),
      q(
        `SELECT id::int AS id, lugar_id::int AS "propiedadId", codigo, nombre, tipo_id::int AS "tipoId", responsable_id::int AS "responsableId",
                capacidad_l::float8 AS "capacidadL", activo
           FROM prop_deposito WHERE lugar_id = ANY($1) ORDER BY id`,
      ),
      q(
        `SELECT i.id::int AS id, i.codigo, i.nombre, i.clase, i.categoria_id::int AS "categoriaId", i.unidad_id::int AS "unidadId",
                i.stock_minimo::float8 AS "stockMinimo",
                CASE WHEN e.item_id IS NULL THEN NULL
                     ELSE json_build_object('unidadCompraId', e.unidad_compra_id::int, 'contenido', e.contenido::float8, 'seguirEnvases', e.seguir_envases) END AS envase,
                i.deposito_habitual_id::int AS "depositoHabitualId", COALESCE(i.ubicacion, '') AS ubicacion, COALESCE(i.descripcion, '') AS descripcion,
                i.foto_url AS "fotoUrl", i.activo,
                COALESCE((SELECT array_agg(clase_id::int ORDER BY clase_id) FROM prop_item_compat_clase WHERE item_id = i.id), '{}'::int[]) AS "compatClases",
                COALESCE((SELECT array_agg(equipo_id::int ORDER BY equipo_id) FROM prop_item_compat_equipo WHERE item_id = i.id), '{}'::int[]) AS "compatEquipos"
           FROM prop_item i LEFT JOIN prop_item_envase e ON e.item_id = i.id ORDER BY i.id`,
        [],
      ),
      q(
        `SELECT e.id::int AS id, e.numero, e.deposito_id::int AS "depositoId", e.proveedor_id::int AS "proveedorId", to_char(e.fecha, ${F}) AS fecha,
                COALESCE(e.nro_documento, '') AS "nroDocumento", e.condicion, e.pagada, to_char(e.vence, ${F}) AS vence,
                COALESCE((SELECT json_agg(json_build_object('itemId', x.item_id::int, 'cantidad', x.cantidad::float8,
                                                            'costoUnit', CASE WHEN $2::boolean THEN x.costo_unit::float8 ELSE 0 END) ORDER BY x.id)
                            FROM prop_entrada_item x WHERE x.entrada_id = e.id), '[]'::json) AS items
           FROM prop_entrada e JOIN prop_deposito d ON d.id = e.deposito_id WHERE d.lugar_id = ANY($1) ORDER BY e.id`,
        [L, C],
      ),
      q(
        `SELECT s.id::int AS id, s.numero, s.deposito_id::int AS "depositoId", to_char(s.fecha, ${F}) AS fecha, s.responsable_id::int AS "responsableId",
                s.equipo_id::int AS "equipoId", s.lote_id::int AS "loteId", COALESCE(s.labor, '') AS labor, s.estado, s.motivo_anulacion AS "motivoAnulacion",
                s.pedido_id::int AS "pedidoId",
                COALESCE((SELECT json_agg(json_build_object('itemId', x.item_id::int, 'cantidad', x.cantidad::float8, 'devuelto', x.devuelto::float8) ORDER BY x.id)
                            FROM prop_salida_item x WHERE x.salida_id = s.id), '[]'::json) AS items
           FROM prop_salida s JOIN prop_deposito d ON d.id = s.deposito_id WHERE d.lugar_id = ANY($1) ORDER BY s.id`,
      ),
      q(
        `SELECT t.id::int AS id, t.numero, t.origen_id::int AS "origenId", t.destino_id::int AS "destinoId", to_char(t.fecha, ${F}) AS fecha, COALESCE(t.nota, '') AS nota,
                COALESCE((SELECT json_agg(json_build_object('itemId', x.item_id::int, 'cantidad', x.cantidad::float8) ORDER BY x.id)
                            FROM prop_traspaso_item x WHERE x.traspaso_id = t.id), '[]'::json) AS items
           FROM prop_traspaso t JOIN prop_deposito o ON o.id = t.origen_id JOIN prop_deposito d ON d.id = t.destino_id
          WHERE o.lugar_id = ANY($1) OR d.lugar_id = ANY($1) ORDER BY t.id`,
      ),
      q(
        `SELECT x.id::int AS id, x.deposito_id::int AS "depositoId", x.item_id::int AS "itemId", to_char(x.fecha, ${F}) AS fecha, x.cantidad::float8 AS cantidad,
                x.motivo_id::int AS "motivoId", COALESCE(x.nota, '') AS nota, x.conteo_id::int AS "conteoId"
           FROM prop_ajuste x JOIN prop_deposito d ON d.id = x.deposito_id WHERE d.lugar_id = ANY($1) ORDER BY x.id`,
      ),
      q(
        `SELECT x.id::int AS id, x.item_id::int AS "itemId", x.deposito_id::int AS "depositoId", to_char(x.fecha, ${F}) AS fecha, x.tipo, x.cantidad::float8 AS cantidad,
                CASE WHEN $2::boolean THEN x.costo::float8 ELSE 0 END AS costo, x.descripcion, x.ajuste_id::int AS "ajusteId"
           FROM prop_incidente x JOIN prop_deposito d ON d.id = x.deposito_id WHERE d.lugar_id = ANY($1) ORDER BY x.id`,
        [L, C],
      ),
      q(
        `SELECT c.id::int AS id, c.deposito_id::int AS "depositoId", to_char(c.fecha, ${F}) AS fecha, c.estado,
                COALESCE((SELECT json_agg(json_build_object('itemId', x.item_id::int, 'sistema', x.sistema::float8, 'contado', x.contado::float8) ORDER BY x.item_id)
                            FROM prop_conteo_item x WHERE x.conteo_id = c.id), '[]'::json) AS lineas
           FROM prop_conteo c JOIN prop_deposito d ON d.id = c.deposito_id WHERE d.lugar_id = ANY($1) ORDER BY c.id`,
      ),
      q(
        `SELECT p.id::int AS id, p.numero, p.lugar_id::int AS "propiedadId", p.solicitante_id::int AS "solicitanteId", to_char(p.fecha, ${F}) AS fecha,
                to_char(p.fecha_necesaria, ${F}) AS "fechaNecesaria", p.estado, COALESCE(p.labor, '') AS labor, p.equipo_id::int AS "equipoId", p.lote_id::int AS "loteId",
                COALESCE(p.nota, '') AS nota, p.motivo_rechazo AS "motivoRechazo",
                COALESCE((SELECT json_agg(json_build_object('itemId', x.item_id::int, 'cantidad', x.cantidad::float8, 'detalle', COALESCE(x.detalle, '')) ORDER BY x.id)
                            FROM prop_pedido_item x WHERE x.pedido_id = p.id), '[]'::json) AS items
           FROM prop_pedido p WHERE p.lugar_id = ANY($1) ORDER BY p.id`,
      ),
      q(
        `SELECT q.id::int AS id, q.activo_id::int AS "activoId", q.codigo, a.nombre,
                CASE WHEN a.tipo_activo = 'VEHICULO' THEN 'VEHICULO' ELSE 'MAQUINARIA' END AS "tipoActivo",
                TRIM(COALESCE(m.nombre, '') || ' ' || COALESCE(mo.modelo, '')) AS "marcaModelo", mo.anho AS anio,
                CASE WHEN mo.placa IS NOT NULL THEN mo.placa WHEN a.serie IS NOT NULL THEN 'Serie ' || a.serie ELSE '' END AS identificador,
                q.lugar_id::int AS "propiedadId", q.clase_id::int AS "claseId", q.tipo_medidor AS "tipoMedidor", q.lectura_inicial::float8 AS "lecturaInicial",
                q.combustible_item_id::int AS "combustibleItemId", q.consumo_ref::float8 AS "consumoRef", q.responsable_id::int AS "responsableId", q.estado, a.imagen AS "fotoUrl"
           FROM prop_equipo q JOIN activo a ON a.id = q.activo_id LEFT JOIN marca m ON m.id = a.marca_id LEFT JOIN motorizados mo ON mo.activo_id = a.id
          WHERE q.lugar_id = ANY($1) ORDER BY q.id`,
      ),
      q(
        `SELECT b.id::int AS id, b.equipo_id::int AS "equipoId", to_char(b.fecha, ${F}) AS fecha, b.operador_id::int AS "operadorId", COALESCE(b.origen, '') AS origen,
                COALESCE(b.destino, '') AS destino, b.lote_id::int AS "loteId", COALESCE(b.labor, '') AS labor, b.lectura_inicial::float8 AS "lecturaInicial",
                b.lectura_final::float8 AS "lecturaFinal", COALESCE(b.nota, '') AS nota
           FROM prop_bitacora_equipo b JOIN prop_equipo q ON q.id = b.equipo_id WHERE q.lugar_id = ANY($1) ORDER BY b.id`,
      ),
      q(
        `SELECT t.id::int AS id, t.equipo_id::int AS "equipoId", t.nombre, t.cada_valor::float8 AS "cadaValor", t.cada_dias AS "cadaDias",
                to_char(t.ultima_fecha, ${F}) AS "ultimaFecha", t.ultima_lectura::float8 AS "ultimaLectura", t.activo,
                COALESCE((SELECT json_agg(json_build_object('itemId', k.item_id::int, 'cantidad', k.cantidad::float8) ORDER BY k.item_id)
                            FROM prop_plan_tarea_kit k WHERE k.tarea_id = t.id), '[]'::json) AS kit
           FROM prop_plan_tarea t JOIN prop_equipo q ON q.id = t.equipo_id WHERE q.lugar_id = ANY($1) ORDER BY t.id`,
      ),
      q(
        `SELECT m.id::int AS id, m.equipo_id::int AS "equipoId", to_char(m.fecha, ${F}) AS fecha, m.tipo, m.lectura::float8 AS lectura, m.taller_id::int AS "tallerId",
                COALESCE(m.descripcion, '') AS descripcion, CASE WHEN $2::boolean THEN m.costo_mano_obra::float8 ELSE 0 END AS "costoManoObra",
                COALESCE((SELECT array_agg(x.tarea_id::int ORDER BY x.tarea_id) FROM prop_mantenimiento_tarea x WHERE x.mantenimiento_id = m.id), '{}'::int[]) AS "tareaIds",
                COALESCE((SELECT json_agg(json_build_object('itemId', si.item_id::int, 'cantidad', si.cantidad::float8) ORDER BY si.id)
                            FROM prop_salida_item si WHERE si.salida_id = m.salida_id), '[]'::json) AS insumos,
                m.salida_id::int AS "salidaId"
           FROM prop_mantenimiento m JOIN prop_equipo q ON q.id = m.equipo_id WHERE q.lugar_id = ANY($1) ORDER BY m.id`,
        [L, C],
      ),
      q(
        `SELECT c.id::int AS id, c.equipo_id::int AS "equipoId", c.deposito_id::int AS "depositoId", c.item_id::int AS "itemId", to_char(c.fecha, ${F}) AS fecha,
                c.litros::float8 AS litros, c.lectura::float8 AS lectura, c.tanque_lleno AS "tanqueLleno", c.operador_id::int AS "operadorId", c.lote_id::int AS "loteId",
                COALESCE(c.labor, '') AS labor
           FROM prop_carga_combustible c JOIN prop_equipo q ON q.id = c.equipo_id WHERE q.lugar_id = ANY($1) ORDER BY c.id`,
      ),
      q(
        `SELECT id::int AS id, lugar_id::int AS "propiedadId", codigo, nombre, superficie_ha::float8 AS "superficieHa", uso_id::int AS "usoId", activo, padre_id::int AS "padreId"
           FROM lote WHERE lugar_id = ANY($1) ORDER BY id`,
      ),
      q(`SELECT id::int AS id, nombre, tipo, to_char(inicio, ${F}) AS inicio, to_char(fin, ${F}) AS fin, estado FROM campana ORDER BY inicio DESC, id DESC`, []),
      q(
        `SELECT x.id::int AS id, x.lote_id::int AS "loteId", x.campana_id::int AS "campanaId", x.cultivo_id::int AS "cultivoId",
                to_char(x.siembra, ${F}) AS siembra, to_char(x.cosecha, ${F}) AS cosecha
           FROM lote_campana x JOIN lote l ON l.id = x.lote_id WHERE l.lugar_id = ANY($1) ORDER BY x.id`,
      ),
    ]);

    return {
      miPersonalId: a.personalId,
      propiedades,
      personal,
      proveedores,
      talleres,
      activosDisponibles,
      listas,
      depositos,
      items: items.map(({ compatClases, compatEquipos, ...i }) => ({
        ...i,
        compat: compatClases.length || compatEquipos.length ? { claseIds: compatClases, equipoIds: compatEquipos } : null,
      })),
      entradas,
      salidas,
      traspasos,
      ajustes,
      incidentes,
      conteos,
      pedidos,
      equipos,
      bitacora,
      planTareas,
      mantenimientos,
      cargas,
      lotes,
      campanas,
      lotesCampana,
    };
  }
}
