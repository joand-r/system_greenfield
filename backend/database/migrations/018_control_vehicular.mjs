/**
 * 018 · Control Vehicular: columnas, permisos por acción y agrupación en la matriz
 *
 * Unión de las migraciones por módulo (antes sueltas: 018_control_vehicular_columnas, 019_control_vehicular_permisos, 020_permisos_por_modulo).
 * Cada parte conserva su texto original y se ejecuta en orden dentro de una sola transacción;
 * `down` las revierte en orden inverso. Idempotente.
 */

const PARTES = [
  // ── 018_control_vehicular_columnas ──
  (() => {
/**
 * 018 · Control Vehicular: columnas sin uso
 *
 *   · actividad_vehicular.comercial_id  Ya nada la escribe (la persona del vehículo se guarda en `personal_id`).
 *   · actividad_foto.descripcion        Ningún formulario la guarda.
 *
 * Cada columna se elimina SOLO si está vacía en todas las filas; si tiene datos se conserva y se avisa.
 * La vista `v_actividades_vehiculares` se redefine sin `comercial_id` (el nombre sale de `personal_id`).
 *
 * Idempotente.
 */

async function up(client) {
  const vacia = async (tabla, columna) => {
    const { rows: ex } = await client.query(
      `SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 AND column_name = $2`,
      [tabla, columna],
    );
    if (!ex.length) return { existe: false, vacia: true };
    const { rows } = await client.query(`SELECT COUNT(${columna}) AS n FROM ${tabla}`);
    return { existe: true, vacia: Number(rows[0].n) === 0, filas: Number(rows[0].n) };
  };

  const comercial = await vacia('actividad_vehicular', 'comercial_id');
  const foto = await vacia('actividad_foto', 'descripcion');
  const conTraspaso = (await client.query(`SELECT to_regclass('public.actividad_traspaso') IS NOT NULL AS t`)).rows[0].t;

  await client.query(`DROP VIEW IF EXISTS v_actividades_vehiculares`);

  if (comercial.existe && comercial.vacia) await client.query(`ALTER TABLE actividad_vehicular DROP COLUMN comercial_id`);
  else if (comercial.existe) console.log(`   ⚠️  Se conserva actividad_vehicular.comercial_id: ${comercial.filas} fila(s) con dato.`);

  if (foto.existe && foto.vacia) await client.query(`ALTER TABLE actividad_foto DROP COLUMN descripcion`);
  else if (foto.existe) console.log(`   ⚠️  Se conserva actividad_foto.descripcion: ${foto.filas} fila(s) con dato.`);

  // Si algún traspaso impidió borrar su tabla (016), la vista lo sigue mostrando
  const t = conTraspaso;
  await client.query(`
    CREATE VIEW v_actividades_vehiculares AS
     SELECT av.id,
        av.codigo,
        av.tipo,
        av.estado,
        av.activo_id,
        mo.placa,
        a.nombre AS vehiculo,
        per.nombre::text AS comercial,
        av.kilometraje,
        av.motivo,
        COALESCE(p.fecha_inicio, ${t ? 't.fecha_inicio, ' : ''}r.fecha, m.fecha_inicio, s.fecha, en.fecha, ba.fecha, inc.fecha)::text AS fecha_inicio,
        to_char(COALESCE(p.hora_inicio, ${t ? 't.hora_inicio, ' : ''}m.hora_inicio, s.hora, en.hora, ba.hora, inc.hora)::interval, 'HH24:MI'::text) AS hora_inicio,
        COALESCE(p.fecha_fin, ${t ? 't.fecha_fin, ' : ''}m.fecha_fin, en.fecha_fin)::text AS fecha_fin,
        to_char(COALESCE(p.hora_fin, ${t ? 't.hora_fin, ' : ''}m.hora_fin, en.hora_fin)::interval, 'HH24:MI'::text) AS hora_fin,
        ${t ? 'pn.nombre::text' : 'NULL::text'} AS comercial_nuevo,
        tl.nombre AS taller,
        m.validacion,
        (( SELECT count(*) AS count
               FROM actividad_foto f
              WHERE f.actividad_id = av.id))::integer AS total_fotos,
        av.created_at,
        s.lugar,
        s.conductor_nombre AS conductor,
        av.personal_id,
        ba.entrega_id
       FROM actividad_vehicular av
         JOIN activo a ON a.id = av.activo_id
         LEFT JOIN motorizados mo ON mo.activo_id = av.activo_id
         LEFT JOIN personal per ON per.id = av.personal_id
         LEFT JOIN actividad_prestamo p ON p.actividad_id = av.id
         ${t ? 'LEFT JOIN actividad_traspaso t ON t.actividad_id = av.id\n         LEFT JOIN usuario pn ON pn.id = t.comercial_nuevo_id' : ''}
         LEFT JOIN actividad_revision r ON r.actividad_id = av.id
         LEFT JOIN actividad_mantenimiento m ON m.actividad_id = av.id
         LEFT JOIN taller tl ON tl.id = m.taller_id
         LEFT JOIN actividad_siniestro s ON s.actividad_id = av.id
         LEFT JOIN actividad_entrega en ON en.actividad_id = av.id
         LEFT JOIN actividad_baja ba ON ba.actividad_id = av.id
         LEFT JOIN actividad_incidencia inc ON inc.actividad_id = av.id;
  `);
}

async function down(client) {
  await client.query(`
    ALTER TABLE actividad_foto ADD COLUMN IF NOT EXISTS descripcion VARCHAR(150);
    ALTER TABLE actividad_vehicular ADD COLUMN IF NOT EXISTS comercial_id BIGINT REFERENCES usuario(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_actvehic_comercial ON actividad_vehicular (comercial_id);
  `);
}

  return { up, down };
  })(),

  // ── 019_control_vehicular_permisos ──
  (() => {
/**
 * 019 · Control Vehicular: permisos por acción
 *
 * Antes un solo permiso (`vehiculos`) servía para todo. Ahora son cuatro, y los tres nuevos cuelgan del primero:
 *   · vehiculos            Ver            Lista, detalle, historial y reportes (es el permiso que ya existía).
 *   · vehiculos_registrar  Registrar      Entregas, préstamos, revisiones, mantenimientos, siniestros, incidencias,
 *                                         solicitudes del encargado, cierres y actas firmadas.
 *   · vehiculos_validar    Validar        Validar la factura del mantenimiento y aprobar, agendar o rechazar solicitudes.
 *   · vehiculos_anular     Anular         Anular actividades y dar de baja un vehículo.
 *
 * Nadie pierde acceso: al crearse cada permiso nuevo lo reciben los roles y usuarios que hoy tienen `vehiculos`
 * (y la misma excepción personal, si la tenían). Después se ajusta desde la matriz de permisos.
 * Idempotente: los accesos se copian solo cuando el permiso se crea.
 */

const GRUPO = 'Control Vehicular';

const NUEVOS = [
  ['vehiculos_registrar', 'Registrar actividades',
   'Registrar entregas, préstamos, revisiones, mantenimientos, siniestros e incidencias; cerrar actividades y subir actas firmadas.'],
  ['vehiculos_validar', 'Validar y aprobar',
   'Validar la factura de un mantenimiento y aprobar, agendar o rechazar las solicitudes de mantenimiento.'],
  ['vehiculos_anular', 'Anular y dar de baja',
   'Anular actividades registradas y dar de baja un vehículo (devolución y fin de la asignación).'],
];

async function up(client) {
  await client.query(
    `UPDATE modulo SET nombre = 'Ver Control Vehicular', grupo = $1,
                       descripcion = 'Ver la flota: vehículos, actividades, solicitudes, historial y reportes (sin registrar ni cambiar nada).'
      WHERE clave = 'vehiculos'`,
    [GRUPO],
  );

  const base = (await client.query(`SELECT ruta, grupo, orden FROM modulo WHERE clave = 'vehiculos'`)).rows[0];
  if (!base) throw new Error('Falta el permiso base "vehiculos"');

  for (const [clave, nombre, descripcion] of NUEVOS) {
    const { rows } = await client.query(
      `INSERT INTO modulo (clave, nombre, descripcion, ruta, grupo, orden) VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (clave) DO UPDATE SET nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion, grupo = EXCLUDED.grupo
       RETURNING id, (xmax = 0) AS nuevo`,
      [clave, nombre, descripcion, base.ruta, GRUPO, base.orden],
    );
    if (!rows[0].nuevo) continue;
    const id = rows[0].id;

    // Los roles que ya entraban a Control Vehicular conservan todo
    await client.query(
      `INSERT INTO rol_modulo (rol_id, modulo_id, acceso)
       SELECT rm.rol_id, $1, TRUE
         FROM rol_modulo rm JOIN modulo v ON v.id = rm.modulo_id AND v.clave = 'vehiculos'
        WHERE rm.acceso
       ON CONFLICT (rol_id, modulo_id) DO UPDATE SET acceso = TRUE`,
      [id],
    );
    // Los usuarios con una excepción propia sobre `vehiculos` (dar o quitar) la repiten en el permiso nuevo
    await client.query(
      `INSERT INTO usuario_modulo (usuario_id, modulo_id, acceso, updated_by)
       SELECT um.usuario_id, $1, um.acceso, um.updated_by
         FROM usuario_modulo um JOIN modulo v ON v.id = um.modulo_id AND v.clave = 'vehiculos'
       ON CONFLICT (usuario_id, modulo_id) DO NOTHING`,
      [id],
    );
  }
}

async function down(client) {
  await client.query(`
    DELETE FROM modulo WHERE clave IN ('vehiculos_registrar', 'vehiculos_validar', 'vehiculos_anular');
    UPDATE modulo SET nombre = 'Control Vehicular', grupo = 'General',
                      descripcion = 'Préstamos, traspasos, revisiones y mantenimientos de vehículos.'
     WHERE clave = 'vehiculos';
  `);
}

  return { up, down };
  })(),

  // ── 020_permisos_por_modulo ──
  (() => {
/**
 * 020 · Permisos agrupados por módulo en la matriz
 *
 * Todo lo de vehículos queda en el grupo "Vehículos": ver Control Vehicular (con sus acciones),
 * Información Vehicular y Mi Vehículo. "General" queda solo con el Panel.
 * Solo cambia cómo se muestran los permisos; nadie gana ni pierde acceso.
 */
const GRUPO = 'Vehículos';

// [clave, orden]: Control Vehicular y sus acciones, luego Información y Mi Vehículo
const ORDEN = [
  ['vehiculos', 2],
  ['vehiculos_registrar', 2],
  ['vehiculos_validar', 2],
  ['vehiculos_anular', 2],
  ['vehiculos_info', 2],
  ['mi_vehiculo', 12],
];

async function up(client) {
  for (const [clave, orden] of ORDEN) {
    await client.query(`UPDATE modulo SET grupo = $1, orden = $2 WHERE clave = $3`, [GRUPO, orden, clave]);
  }
}

async function down(client) {
  await client.query(`UPDATE modulo SET grupo = 'Control Vehicular' WHERE clave IN ('vehiculos', 'vehiculos_registrar', 'vehiculos_validar', 'vehiculos_anular')`);
  await client.query(`UPDATE modulo SET grupo = 'General' WHERE clave IN ('vehiculos_info', 'mi_vehiculo')`);
  await client.query(`UPDATE modulo SET orden = 13 WHERE clave = 'vehiculos_info'`);
}

  return { up, down };
  })(),

];

export async function up(client) {
  for (const parte of PARTES) await parte.up(client);
}

export async function down(client) {
  for (const parte of [...PARTES].reverse()) await parte.down(client);
}
