/**
 * 023 · El «Mantenimiento rutinario» (tipo Preventivo) también cuenta como cambio de aceite
 *
 * En esta flota el mantenimiento rutinario incluye el cambio de aceite, así que ya no se alerta
 * por aceite a un vehículo al que se le hizo su rutinario hace poco.
 * El conteo de km del «Cambio de aceite» parte del último servicio de tipo «Cambio de aceite» o «Preventivo».
 * Solo cambia la vista (no se toca ningún dato). `down` deja la vista como en la 022.
 */
import { up as up022 } from './022_alertas_km_confiables.mjs';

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
     LEFT JOIN LATERAL ( SELECT t.id FROM tipo_mantenimiento t WHERE lower(t.nombre) = 'preventivo' LIMIT 1) tm_rut ON (r.tipo_mantenimiento_id = (SELECT t2.id FROM tipo_mantenimiento t2 WHERE lower(t2.nombre) = 'cambio de aceite' LIMIT 1))
     CROSS JOIN LATERAL ( SELECT av.kilometraje AS km,
            (m.fecha_inicio)::text AS fecha
           FROM ((actividad_vehicular av
             JOIN actividad_mantenimiento m ON ((m.actividad_id = av.id)))
             JOIN mantenimiento_detalle md ON ((md.mantenimiento_id = av.id)))
          WHERE ((av.activo_id = v.id) AND (av.estado = 'FINALIZADA'::estadoactividadvehicular) AND (md.tipo_mantenimiento_id IN (r.tipo_mantenimiento_id, tm_rut.id)) AND (md.realizado IS NOT FALSE) AND (av.kilometraje > 0))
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

export async function up(client) {
  await client.query('DROP VIEW IF EXISTS v_alertas_vehiculo');
  await client.query(`CREATE VIEW v_alertas_vehiculo AS ${VISTA_NUEVA}`);
}

export async function down(client) {
  await up022(client);
}
