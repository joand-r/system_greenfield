/**
 * 022 · Alertas por kilometraje: que no salten por datos incompletos ni por kilómetros mal digitados
 *
 * Problema: el cambio de aceite salía en alerta en camionetas a las que se lo hicieron hace poco.
 * Causas (la vista `v_alertas_vehiculo` calculaba mal en dos casos):
 *
 *   1. Kilometraje actual = el MAYOR kilometraje de todos los registros. Un solo número mal digitado
 *      (por ejemplo 712.420 en vez de 71.242) dejaba "recorridos" enormes para siempre.
 *      Ahora se usa la ÚLTIMA lectura registrada (por fecha), igual que haría una persona.
 *   2. Base del conteo = el MAYOR kilometraje donde se hizo el servicio, y si el servicio nunca se
 *      registró se contaba desde el "primer registro" del vehículo. Ahora se cuenta desde el ÚLTIMO
 *      servicio hecho (por fecha) y, si el vehículo todavía no tiene ninguno registrado, NO se alerta
 *      (no se puede saber cuánto lleva).
 *
 * También se ignoran los registros con kilometraje 0 (dato vacío). La parte «REPETIDO» no cambia.
 * Solo cambia la vista: no se toca ningún dato. `down` deja la vista como estaba.
 */

const VISTA_NUEVA = `
SELECT v.id AS activo_id,
    'KM'::text AS tipo,
    tm.nombre AS servicio,
    r.cada_km,
    base.km AS km_base,
    lectura.km AS km_actual,
    (lectura.km - base.km) AS km_recorridos,
    NULL::bigint AS solicitud_id,
    NULL::text AS comercial,
    base.fecha AS fecha_base
   FROM v_vehiculos_control v
     CROSS JOIN regla_alerta_km r
     JOIN tipo_mantenimiento tm ON ((tm.id = r.tipo_mantenimiento_id))
     CROSS JOIN LATERAL ( SELECT av.kilometraje AS km,
            (m.fecha_inicio)::text AS fecha
           FROM ((actividad_vehicular av
             JOIN actividad_mantenimiento m ON ((m.actividad_id = av.id)))
             JOIN mantenimiento_detalle md ON ((md.mantenimiento_id = av.id)))
          WHERE ((av.activo_id = v.id) AND (av.estado = 'FINALIZADA'::estadoactividadvehicular) AND (md.tipo_mantenimiento_id = r.tipo_mantenimiento_id) AND (md.realizado IS NOT FALSE) AND (av.kilometraje > 0))
          ORDER BY m.fecha_inicio DESC, av.id DESC
         LIMIT 1) base
     CROSS JOIN LATERAL ( SELECT GREATEST(av.kilometraje, COALESCE(p.km_devolucion, 0)) AS km
           FROM (actividad_vehicular av
             LEFT JOIN actividad_prestamo p ON ((p.actividad_id = av.id)))
          WHERE ((av.activo_id = v.id) AND (av.estado <> 'ANULADA'::estadoactividadvehicular) AND (av.kilometraje > 0))
          ORDER BY av.created_at DESC, av.id DESC
         LIMIT 1) lectura
  WHERE (r.activo AND ((lectura.km - base.km) >= r.cada_km) AND (NOT (EXISTS ( SELECT 1
           FROM ((actividad_vehicular av
             JOIN actividad_mantenimiento m ON (((m.actividad_id = av.id) AND (m.fecha_fin IS NULL))))
             JOIN mantenimiento_detalle md ON ((md.mantenimiento_id = av.id)))
          WHERE ((av.activo_id = v.id) AND (av.estado = 'EN_CURSO'::estadoactividadvehicular) AND (md.tipo_mantenimiento_id = r.tipo_mantenimiento_id))))))
UNION ALL
 SELECT s.activo_id,
    'REPETIDO'::text AS tipo,
    tm.nombre AS servicio,
    NULL::integer AS cada_km,
    ult.kilometraje AS km_base,
    NULL::integer AS km_actual,
    NULL::integer AS km_recorridos,
    s.id AS solicitud_id,
    u.nombre AS comercial,
    ult.fecha AS fecha_base
   FROM (((((solicitud_mantenimiento s
     JOIN usuario u ON ((u.id = s.comercial_id)))
     JOIN solicitud_mantenimiento_detalle d ON ((d.solicitud_id = s.id)))
     JOIN tipo_mantenimiento tm ON ((tm.id = d.tipo_mantenimiento_id)))
     JOIN LATERAL ( SELECT av.id,
            av.kilometraje,
            (m.fecha_inicio)::text AS fecha
           FROM (actividad_vehicular av
             JOIN actividad_mantenimiento m ON ((m.actividad_id = av.id)))
          WHERE ((av.activo_id = s.activo_id) AND (av.estado <> 'ANULADA'::estadoactividadvehicular))
          ORDER BY m.fecha_inicio DESC, av.id DESC
         LIMIT 1) ult ON (true))
     JOIN mantenimiento_detalle md ON (((md.mantenimiento_id = ult.id) AND (md.tipo_mantenimiento_id = d.tipo_mantenimiento_id))))
  WHERE (s.estado = ANY (ARRAY['PENDIENTE'::estadosolicitudmantenimiento, 'FIRMADA'::estadosolicitudmantenimiento, 'RESERVADA'::estadosolicitudmantenimiento]))`;

const VISTA_ANTERIOR = `
SELECT v.id AS activo_id,
    'KM'::text AS tipo,
    tm.nombre AS servicio,
    r.cada_km,
    base.km AS km_base,
    v.kilometraje_actual AS km_actual,
    (v.kilometraje_actual - base.km) AS km_recorridos,
    NULL::bigint AS solicitud_id,
    NULL::text AS comercial,
    base.fecha AS fecha_base
   FROM v_vehiculos_control v
     CROSS JOIN regla_alerta_km r
     JOIN tipo_mantenimiento tm ON ((tm.id = r.tipo_mantenimiento_id))
     CROSS JOIN LATERAL ( SELECT COALESCE(( SELECT max(av.kilometraje) AS max
                   FROM (actividad_vehicular av
                     JOIN mantenimiento_detalle md ON ((md.mantenimiento_id = av.id)))
                  WHERE ((av.activo_id = v.id) AND (av.estado = 'FINALIZADA'::estadoactividadvehicular) AND (md.tipo_mantenimiento_id = r.tipo_mantenimiento_id) AND (md.realizado IS NOT FALSE))), ( SELECT min(av.kilometraje) AS min
                   FROM actividad_vehicular av
                  WHERE ((av.activo_id = v.id) AND (av.estado <> 'ANULADA'::estadoactividadvehicular))), 0) AS km,
            ( SELECT (max(m.fecha_inicio))::text AS max
                   FROM ((actividad_vehicular av
                     JOIN actividad_mantenimiento m ON ((m.actividad_id = av.id)))
                     JOIN mantenimiento_detalle md ON ((md.mantenimiento_id = av.id)))
                  WHERE ((av.activo_id = v.id) AND (av.estado = 'FINALIZADA'::estadoactividadvehicular) AND (md.tipo_mantenimiento_id = r.tipo_mantenimiento_id) AND (md.realizado IS NOT FALSE))) AS fecha) base
  WHERE (r.activo AND ((v.kilometraje_actual - base.km) >= r.cada_km) AND (NOT (EXISTS ( SELECT 1
           FROM ((actividad_vehicular av
             JOIN actividad_mantenimiento m ON (((m.actividad_id = av.id) AND (m.fecha_fin IS NULL))))
             JOIN mantenimiento_detalle md ON ((md.mantenimiento_id = av.id)))
          WHERE ((av.activo_id = v.id) AND (av.estado = 'EN_CURSO'::estadoactividadvehicular) AND (md.tipo_mantenimiento_id = r.tipo_mantenimiento_id))))))
UNION ALL
 SELECT s.activo_id,
    'REPETIDO'::text AS tipo,
    tm.nombre AS servicio,
    NULL::integer AS cada_km,
    ult.kilometraje AS km_base,
    NULL::integer AS km_actual,
    NULL::integer AS km_recorridos,
    s.id AS solicitud_id,
    u.nombre AS comercial,
    ult.fecha AS fecha_base
   FROM (((((solicitud_mantenimiento s
     JOIN usuario u ON ((u.id = s.comercial_id)))
     JOIN solicitud_mantenimiento_detalle d ON ((d.solicitud_id = s.id)))
     JOIN tipo_mantenimiento tm ON ((tm.id = d.tipo_mantenimiento_id)))
     JOIN LATERAL ( SELECT av.id,
            av.kilometraje,
            (m.fecha_inicio)::text AS fecha
           FROM (actividad_vehicular av
             JOIN actividad_mantenimiento m ON ((m.actividad_id = av.id)))
          WHERE ((av.activo_id = s.activo_id) AND (av.estado <> 'ANULADA'::estadoactividadvehicular))
          ORDER BY m.fecha_inicio DESC, av.id DESC
         LIMIT 1) ult ON (true))
     JOIN mantenimiento_detalle md ON (((md.mantenimiento_id = ult.id) AND (md.tipo_mantenimiento_id = d.tipo_mantenimiento_id))))
  WHERE (s.estado = ANY (ARRAY['PENDIENTE'::estadosolicitudmantenimiento, 'FIRMADA'::estadosolicitudmantenimiento, 'RESERVADA'::estadosolicitudmantenimiento]));`;

export async function up(client) {
  await client.query('DROP VIEW IF EXISTS v_alertas_vehiculo');
  await client.query(`CREATE VIEW v_alertas_vehiculo AS ${VISTA_NUEVA}`);
}

export async function down(client) {
  await client.query('DROP VIEW IF EXISTS v_alertas_vehiculo');
  await client.query(`CREATE VIEW v_alertas_vehiculo AS ${VISTA_ANTERIOR}`);
}
