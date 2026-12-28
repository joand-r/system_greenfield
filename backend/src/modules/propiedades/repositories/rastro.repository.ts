import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';

const CONTEXTO: Record<string, string> = {
  listas_valores_unicos: `SELECT NULL::bigint AS lugar_id, nombre AS ref FROM listas_valores_unicos WHERE id = $1`,
  lugar_personal: `SELECT id AS lugar_id, nombre AS ref FROM lugar WHERE id = $1`,
  prop_persona: `SELECT lugar_id, nombre AS ref FROM prop_persona WHERE id = $1`,
  prop_deposito: `SELECT lugar_id, nombre AS ref FROM prop_deposito WHERE id = $1`,
  prop_item: `SELECT NULL::bigint AS lugar_id, nombre AS ref FROM prop_item WHERE id = $1`,
  prop_entrada: `SELECT d.lugar_id, e.numero AS ref FROM prop_entrada e JOIN prop_deposito d ON d.id = e.deposito_id WHERE e.id = $1`,
  prop_salida: `SELECT d.lugar_id, s.numero AS ref FROM prop_salida s JOIN prop_deposito d ON d.id = s.deposito_id WHERE s.id = $1`,
  prop_traspaso: `SELECT d.lugar_id, t.numero AS ref FROM prop_traspaso t JOIN prop_deposito d ON d.id = t.origen_id WHERE t.id = $1`,
  prop_conteo: `SELECT d.lugar_id, d.nombre AS ref FROM prop_conteo c JOIN prop_deposito d ON d.id = c.deposito_id WHERE c.id = $1`,
  prop_ajuste: `SELECT d.lugar_id, i.nombre AS ref FROM prop_ajuste a JOIN prop_deposito d ON d.id = a.deposito_id JOIN prop_item i ON i.id = a.item_id WHERE a.id = $1`,
  prop_incidente: `SELECT d.lugar_id, i.nombre AS ref FROM prop_incidente n JOIN prop_deposito d ON d.id = n.deposito_id JOIN prop_item i ON i.id = n.item_id WHERE n.id = $1`,
  prop_equipo: `SELECT lugar_id, codigo AS ref FROM prop_equipo WHERE id = $1`,
  prop_bitacora_equipo: `SELECT q.lugar_id, q.codigo AS ref FROM prop_bitacora_equipo b JOIN prop_equipo q ON q.id = b.equipo_id WHERE b.id = $1`,
  prop_plan_tarea: `SELECT q.lugar_id, q.codigo AS ref FROM prop_plan_tarea t JOIN prop_equipo q ON q.id = t.equipo_id WHERE t.id = $1`,
  prop_mantenimiento: `SELECT q.lugar_id, q.codigo AS ref FROM prop_mantenimiento m JOIN prop_equipo q ON q.id = m.equipo_id WHERE m.id = $1`,
  prop_solicitud_mant: `SELECT lugar_id, numero AS ref FROM prop_solicitud_mant WHERE id = $1`,
  prop_carga_combustible: `SELECT q.lugar_id, q.codigo AS ref FROM prop_carga_combustible c JOIN prop_equipo q ON q.id = c.equipo_id WHERE c.id = $1`,
  lote: `SELECT lugar_id, codigo AS ref FROM lote WHERE id = $1`,
  campana: `SELECT NULL::bigint AS lugar_id, nombre AS ref FROM campana WHERE id = $1`,
  lote_campana: `SELECT lo.lugar_id, lo.codigo AS ref FROM lote_campana lc JOIN lote lo ON lo.id = lc.lote_id WHERE lc.id = $1`,
};

const LINEAS = (tabla: string, fk: string, extra = '') =>
  `COALESCE((SELECT jsonb_agg(i.nombre || ' × ' || trim_scale(x.cantidad)::text${extra} ORDER BY i.nombre) FROM ${tabla} x JOIN prop_item i ON i.id = x.item_id WHERE x.${fk} = %ID%), '[]'::jsonb)`;

const FOTO: Record<string, string> = {
  listas_valores_unicos: `SELECT jsonb_build_object('Lista', lista, 'Nombre', nombre, 'Activo', activo) AS f FROM listas_valores_unicos WHERE id = $1`,
  lugar_personal: `SELECT jsonb_build_object('Encargados', COALESCE((SELECT jsonb_agg(pe.nombre ORDER BY pe.nombre) FROM lugar_personal lp JOIN personal pe ON pe.id = lp.personal_id WHERE lp.lugar_id = $1), '[]'::jsonb)) AS f`,
  prop_persona: `SELECT jsonb_build_object('Tipo', p.tipo, 'Nombre', p.nombre, 'CI', p.ci, 'Propiedad', l.nombre, 'Activo', p.activo) AS f
                   FROM prop_persona p LEFT JOIN lugar l ON l.id = p.lugar_id WHERE p.id = $1`,
  prop_deposito: `SELECT jsonb_build_object('Nombre', d.nombre, 'Tipo', t.nombre, 'Capacidad (L)', d.capacidad_l, 'Responsable', pe.nombre, 'Activo', d.activo) AS f
                    FROM prop_deposito d LEFT JOIN listas_valores_unicos t ON t.id = d.tipo_id LEFT JOIN personal pe ON pe.id = d.responsable_id WHERE d.id = $1`,
  prop_item: `SELECT jsonb_build_object('Nombre', i.nombre, 'Clase', i.clase, 'Categoría', c.nombre, 'Unidad', u.nombre, 'Stock mínimo', i.stock_minimo,
                  'Depósito habitual', d.nombre, 'Ubicación', i.ubicacion, 'Activo', i.activo,
                  'Envase', (SELECT uc.nombre || ' de ' || trim_scale(e.contenido)::text FROM prop_item_envase e JOIN listas_valores_unicos uc ON uc.id = e.unidad_compra_id WHERE e.item_id = i.id),
                  'Clases compatibles', COALESCE((SELECT jsonb_agg(cl.nombre ORDER BY cl.nombre) FROM prop_item_compat_clase cc JOIN listas_valores_unicos cl ON cl.id = cc.clase_id WHERE cc.item_id = i.id), '[]'::jsonb),
                  'Equipos compatibles', COALESCE((SELECT jsonb_agg(q.codigo ORDER BY q.codigo) FROM prop_item_compat_equipo ce JOIN prop_equipo q ON q.id = ce.equipo_id WHERE ce.item_id = i.id), '[]'::jsonb)) AS f
                FROM prop_item i LEFT JOIN listas_valores_unicos c ON c.id = i.categoria_id LEFT JOIN listas_valores_unicos u ON u.id = i.unidad_id
                LEFT JOIN prop_deposito d ON d.id = i.deposito_habitual_id WHERE i.id = $1`,
  prop_entrada: `SELECT jsonb_build_object('Número', e.numero, 'Depósito', d.nombre, 'Proveedor', pr.nombre, 'Fecha', e.fecha, 'Nro. documento', e.nro_documento,
                   'Condición', e.condicion, 'Pagada', e.pagada,
                   'Ítems', ${LINEAS('prop_entrada_item', 'entrada_id', ` || ' (costo ' || trim_scale(x.costo_unit)::text || ')'`).replace('%ID%', 'e.id')}) AS f
                   FROM prop_entrada e JOIN prop_deposito d ON d.id = e.deposito_id LEFT JOIN proveedor pr ON pr.id = e.proveedor_id WHERE e.id = $1`,
  prop_salida: `SELECT jsonb_build_object('Número', s.numero, 'Depósito', d.nombre, 'Fecha', s.fecha, 'Estado', s.estado, 'Entregado a', s.entregado_a, 'Destino', s.destino,
                  'Equipo', q.codigo, 'Lote', lo.codigo, 'Labor', s.labor, 'Nota', s.nota, 'Motivo de anulación', s.motivo_anulacion,
                  'Ítems', ${LINEAS('prop_salida_item', 'salida_id').replace('%ID%', 's.id')}) AS f
                  FROM prop_salida s JOIN prop_deposito d ON d.id = s.deposito_id LEFT JOIN prop_equipo q ON q.id = s.equipo_id LEFT JOIN lote lo ON lo.id = s.lote_id WHERE s.id = $1`,
  prop_traspaso: `SELECT jsonb_build_object('Número', t.numero, 'Origen', o.nombre, 'Destino', d.nombre, 'Fecha', t.fecha, 'Nota', t.nota,
                    'Ítems', ${LINEAS('prop_traspaso_item', 'traspaso_id').replace('%ID%', 't.id')}) AS f
                    FROM prop_traspaso t JOIN prop_deposito o ON o.id = t.origen_id JOIN prop_deposito d ON d.id = t.destino_id WHERE t.id = $1`,
  prop_conteo: `SELECT jsonb_build_object('Depósito', d.nombre, 'Fecha', c.fecha, 'Estado', c.estado) AS f FROM prop_conteo c JOIN prop_deposito d ON d.id = c.deposito_id WHERE c.id = $1`,
  prop_ajuste: `SELECT jsonb_build_object('Depósito', d.nombre, 'Ítem', i.nombre, 'Cantidad', trim_scale(a.cantidad), 'Motivo', m.nombre, 'Nota', a.nota, 'Fecha', a.fecha) AS f
                  FROM prop_ajuste a JOIN prop_deposito d ON d.id = a.deposito_id JOIN prop_item i ON i.id = a.item_id LEFT JOIN listas_valores_unicos m ON m.id = a.motivo_id WHERE a.id = $1`,
  prop_incidente: `SELECT jsonb_build_object('Ítem', i.nombre, 'Depósito', d.nombre, 'Tipo', n.tipo, 'Cantidad', trim_scale(n.cantidad), 'Costo', n.costo, 'Descripción', n.descripcion, 'Fecha', n.fecha) AS f
                     FROM prop_incidente n JOIN prop_deposito d ON d.id = n.deposito_id JOIN prop_item i ON i.id = n.item_id WHERE n.id = $1`,
  prop_equipo: `SELECT jsonb_build_object('Código', q.codigo, 'Propiedad', l.nombre, 'Clase', cl.nombre, 'Medidor', q.tipo_medidor, 'Lectura inicial', q.lectura_inicial,
                  'Combustible', i.nombre, 'Consumo de referencia', q.consumo_ref, 'Responsable', pe.nombre, 'Estado', q.estado, 'Nro. de motor', q.nro_motor) AS f
                  FROM prop_equipo q JOIN lugar l ON l.id = q.lugar_id LEFT JOIN listas_valores_unicos cl ON cl.id = q.clase_id LEFT JOIN prop_item i ON i.id = q.combustible_item_id
                  LEFT JOIN personal pe ON pe.id = q.responsable_id WHERE q.id = $1`,
  prop_bitacora_equipo: `SELECT jsonb_build_object('Equipo', q.codigo, 'Fecha', b.fecha, 'Operador', op.nombre, 'Origen', b.origen, 'Destino', b.destino, 'Lote', lo.codigo, 'Labor', b.labor,
                           'Lectura inicial', b.lectura_inicial, 'Lectura final', b.lectura_final, 'Nota', b.nota) AS f
                           FROM prop_bitacora_equipo b JOIN prop_equipo q ON q.id = b.equipo_id LEFT JOIN prop_persona op ON op.id = b.operador_id LEFT JOIN lote lo ON lo.id = b.lote_id WHERE b.id = $1`,
  prop_plan_tarea: `SELECT jsonb_build_object('Equipo', q.codigo, 'Tarea', t.nombre, 'Cada (horas/km)', t.cada_valor, 'Cada (días)', t.cada_dias, 'Última vez', t.ultima_fecha,
                      'Última lectura', t.ultima_lectura, 'Activa', t.activo) AS f
                      FROM prop_plan_tarea t JOIN prop_equipo q ON q.id = t.equipo_id WHERE t.id = $1`,
  prop_mantenimiento: `SELECT jsonb_build_object('Equipo', q.codigo, 'Fecha', m.fecha, 'Tipo', m.tipo, 'Lectura', m.lectura, 'Taller', ta.nombre, 'Descripción', m.descripcion) AS f
                         FROM prop_mantenimiento m JOIN prop_equipo q ON q.id = m.equipo_id LEFT JOIN taller ta ON ta.id = m.taller_id WHERE m.id = $1`,
  prop_solicitud_mant: `SELECT jsonb_build_object('Número', s.numero, 'Equipo', q.codigo, 'Tipo', s.tipo, 'Urgencia', s.urgencia, 'Descripción', s.descripcion, 'Taller', ta.nombre,
                          'Monto estimado', s.monto_estimado, 'Monto aprobado', s.monto_aprobado, 'Estado', s.estado, 'Motivo', s.motivo, 'Sin aprobación previa', s.sin_aprobacion_previa) AS f
                          FROM prop_solicitud_mant s JOIN prop_equipo q ON q.id = s.equipo_id LEFT JOIN taller ta ON ta.id = s.taller_id WHERE s.id = $1`,
  prop_carga_combustible: `SELECT jsonb_build_object('Equipo', q.codigo, 'Tanque', d.nombre, 'Combustible', i.nombre, 'Fecha', c.fecha, 'Litros', trim_scale(c.litros), 'Lectura', c.lectura,
                             'Tanque lleno', c.tanque_lleno, 'Operador', op.nombre, 'Lote', lo.codigo, 'Labor', c.labor) AS f
                             FROM prop_carga_combustible c JOIN prop_equipo q ON q.id = c.equipo_id JOIN prop_deposito d ON d.id = c.deposito_id JOIN prop_item i ON i.id = c.item_id
                             LEFT JOIN prop_persona op ON op.id = c.operador_id LEFT JOIN lote lo ON lo.id = c.lote_id WHERE c.id = $1`,
  lote: `SELECT jsonb_build_object('Código', lo.codigo, 'Nombre', lo.nombre, 'Propiedad', l.nombre, 'Superficie (ha)', lo.superficie_ha, 'Uso', u.nombre, 'Activo', lo.activo) AS f
           FROM lote lo JOIN lugar l ON l.id = lo.lugar_id LEFT JOIN listas_valores_unicos u ON u.id = lo.uso_id WHERE lo.id = $1`,
  campana: `SELECT jsonb_build_object('Nombre', nombre, 'Tipo', tipo, 'Inicio', inicio, 'Fin', fin, 'Estado', estado) AS f FROM campana WHERE id = $1`,
  lote_campana: `SELECT jsonb_build_object('Lote', lo.codigo, 'Campaña', ca.nombre, 'Cultivo', cu.nombre, 'Siembra', lc.siembra, 'Cosecha', lc.cosecha) AS f
                   FROM lote_campana lc JOIN lote lo ON lo.id = lc.lote_id JOIN campana ca ON ca.id = lc.campana_id LEFT JOIN listas_valores_unicos cu ON cu.id = lc.cultivo_id WHERE lc.id = $1`,
};

export interface ContextoRegistro {
  lugar_id: number | null;
  ref: string | null;
}

@Injectable()
export class RastroRepository {
  async contexto(c: PoolClient, tabla: string, id: number | null): Promise<ContextoRegistro | null> {
    if (!CONTEXTO[tabla]) return null;
    const r = await c.query(CONTEXTO[tabla], [id]);
    return r.rows[0] ?? null;
  }

  async foto(c: PoolClient, tabla: string, id: number | null): Promise<Record<string, unknown> | null> {
    if (!FOTO[tabla]) return null;
    const r = await c.query(FOTO[tabla], [id]);
    return r.rows[0]?.f ?? null;
  }
}
