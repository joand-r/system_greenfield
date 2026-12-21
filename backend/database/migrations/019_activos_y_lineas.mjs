/**
 * 019 · Activos y Líneas: permisos "ver" y "registrar", clasificación DIVERSO y limpieza de vistas sin uso
 *
 * Unión de las migraciones por módulo (antes sueltas: 019_activos_y_lineas y 021_limpieza_vistas;
 * esta última también quita la vista sin uso de Trials, `trials.v_parcela_campo`).
 * Cada parte conserva su texto original y se ejecuta en orden dentro de una sola transacción;
 * `down` las revierte en orden inverso. Idempotente.
 */

const PARTES = [
  // ── 021_permisos_activos_y_lineas ──
  (() => {
/**
 * 021 · Permisos de Activos y de Líneas separados en "ver" y "registrar"
 *
 *  Activos            · activos (ver)     + activos_registrar      (crear y editar activos)
 *                     · movimientos (ver) + movimientos_registrar  (registrar movimientos)
 *  Líneas y celulares · lineas (ver)      + lineas_registrar       (crear/editar líneas y planes, transferir, cambiar plan o equipo, dar de baja)
 *                     · celulares (ver)   + celulares_registrar    (cambiar el estado y dar de baja celulares)
 *
 * Además se ordena la matriz de permisos por módulo (solo cambia cómo se muestran):
 *  Vehículos       · el Dashboard de Vehículos va primero
 *  Caja chica      · "Crear cajas chicas" pasa de Gestión a Caja chica, al final del grupo
 *  Administración  · Usuarios comerciales
 *
 * Nadie pierde acceso: cada permiso nuevo se copia de quien tenía el de origen (roles y excepciones por usuario).
 * "celulares" y "celulares_registrar" salen de "lineas", donde estaban incluidos.
 * Idempotente: los accesos se copian solo cuando el permiso se crea.
 */

const GRUPO_ACTIVOS = 'Activos';
const GRUPO_LINEAS = 'Líneas y celulares';

// Los permisos que ya existen: solo cambia cómo se muestran
const EXISTENTES = [
  ['activos', 'Ver activos', 'Ver el inventario de activos, su detalle y sus fotos (sin registrar ni cambiar nada).', GRUPO_ACTIVOS, 3],
  ['movimientos', 'Ver movimientos', 'Ver el historial de movimientos de activos entre sedes.', GRUPO_ACTIVOS, 3],
  ['lineas', 'Ver líneas', 'Ver líneas, planes, telefonías, personal y el historial de cada línea (sin cambiar nada).', GRUPO_LINEAS, 4],
];

// Los nuevos: [clave, nombre, descripción, grupo, orden, ruta, copiar de]
const NUEVOS = [
  ['activos_registrar', 'Registrar y editar activos', 'Registrar activos nuevos y editar los existentes.', GRUPO_ACTIVOS, 3, '/admin/activos', 'activos'],
  ['movimientos_registrar', 'Registrar movimientos', 'Registrar el traslado de un activo a otra sede o sucursal.', GRUPO_ACTIVOS, 3, '/admin/movimientos', 'movimientos'],
  ['lineas_registrar', 'Registrar y editar líneas', 'Crear y editar líneas y planes, transferir, cambiar plan o equipo y dar de baja.', GRUPO_LINEAS, 4, '/admin/lineas', 'lineas'],
  ['celulares', 'Ver celulares', 'Ver los celulares, su ficha técnica y a quién están asignados.', GRUPO_LINEAS, 4, '/admin/lineas/celulares', 'lineas'],
  ['celulares_registrar', 'Cambiar estado de celulares', 'Cambiar el estado operativo de un celular y darlo de baja. Registrar uno nuevo requiere "Registrar y editar activos".', GRUPO_LINEAS, 4, '/admin/lineas/celulares', 'lineas'],
];

// [clave, grupo, orden, nombre (opcional)]
const REORDENAR = [
  ['dashboard_vehiculos', 'Vehículos', 1, null],
  ['caja_alertas', 'Caja chica', 22, null],
  ['caja_config', 'Caja chica', 23, 'Crear cajas chicas'],
  ['usuarios_comerciales', 'Administración', 18, null],
];

async function up(client) {
  for (const [clave, grupo, orden, nombre] of REORDENAR) {
    await client.query(`UPDATE modulo SET grupo = $2, orden = $3, nombre = COALESCE($4, nombre) WHERE clave = $1`, [clave, grupo, orden, nombre]);
  }
  for (const [clave, nombre, descripcion, grupo, orden] of EXISTENTES) {
    await client.query(`UPDATE modulo SET nombre = $2, descripcion = $3, grupo = $4, orden = $5 WHERE clave = $1`, [clave, nombre, descripcion, grupo, orden]);
  }

  // Los celulares se crean antes que sus acciones para que el orden de ids sea natural
  for (const [clave, nombre, descripcion, grupo, orden, ruta, origen] of NUEVOS) {
    const { rows } = await client.query(
      `INSERT INTO modulo (clave, nombre, descripcion, ruta, grupo, orden) VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (clave) DO UPDATE SET nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion, grupo = EXCLUDED.grupo, orden = EXCLUDED.orden
       RETURNING id, (xmax = 0) AS nuevo`,
      [clave, nombre, descripcion, ruta, grupo, orden],
    );
    if (!rows[0].nuevo) continue;
    const id = rows[0].id;

    await client.query(
      `INSERT INTO rol_modulo (rol_id, modulo_id, acceso)
       SELECT rm.rol_id, $1, TRUE
         FROM rol_modulo rm JOIN modulo o ON o.id = rm.modulo_id AND o.clave = $2
        WHERE rm.acceso
       ON CONFLICT (rol_id, modulo_id) DO UPDATE SET acceso = TRUE`,
      [id, origen],
    );
    await client.query(
      `INSERT INTO usuario_modulo (usuario_id, modulo_id, acceso, updated_by)
       SELECT um.usuario_id, $1, um.acceso, um.updated_by
         FROM usuario_modulo um JOIN modulo o ON o.id = um.modulo_id AND o.clave = $2
       ON CONFLICT (usuario_id, modulo_id) DO NOTHING`,
      [id, origen],
    );
  }
}

async function down(client) {
  await client.query(`
    UPDATE modulo SET grupo = 'Dashboard', orden = 14 WHERE clave = 'dashboard_vehiculos';
    UPDATE modulo SET orden = 23 WHERE clave = 'caja_alertas';
    UPDATE modulo SET grupo = 'Gestión', orden = 22, nombre = 'Cajas y tipos de gasto' WHERE clave = 'caja_config';
    UPDATE modulo SET grupo = 'Gestión' WHERE clave = 'usuarios_comerciales';
  `);
  await client.query(`DELETE FROM modulo WHERE clave IN ('activos_registrar', 'movimientos_registrar', 'lineas_registrar', 'celulares', 'celulares_registrar')`);
  await client.query(`
    UPDATE modulo SET nombre = 'Activos', descripcion = NULL, grupo = 'Operación' WHERE clave = 'activos';
    UPDATE modulo SET nombre = 'Movimientos', descripcion = NULL, grupo = 'Operación' WHERE clave = 'movimientos';
    UPDATE modulo SET nombre = 'Líneas y Teléfono', descripcion = NULL, grupo = 'Operación' WHERE clave = 'lineas';
  `);
}

  return { up, down };
  })(),

  // ── 022_activos_diversos ──
  (() => {
/**
 * 022 · Clasificación "Activos Diversos"
 *
 * Se agrega un tercer valor a la clasificación del activo (hasta hoy: FIJO y MENOR):
 *   DIVERSO → "Activos Diversos": bienes que se usan aquí pero no son patrimonio de la empresa
 *             (por ejemplo, vehículos externos que igual necesitan Control Vehicular y mantenimientos).
 *
 * No agrega columnas ni toca filas: solo amplía el enum que ya usa activo.clasificacion.
 * Idempotente (IF NOT EXISTS).
 *
 * down: PostgreSQL no permite quitar un valor de un enum; el valor queda definido sin uso.
 */

async function up(client) {
  await client.query(`ALTER TYPE clasificacionactivo ADD VALUE IF NOT EXISTS 'DIVERSO'`);
}

async function down() {
  // Un valor de enum no se puede eliminar sin recrear el tipo; se deja sin cambios.
}

  return { up, down };
  })(),

  // ── 021_limpieza_vistas (antes 026_limpieza_vistas_sin_uso) ──
  (() => {
/**
 * 026 · Limpieza: quita 4 vistas que ningún código del sistema usa
 *
 *   · v_activos_detalle, v_lineas_detalle, v_resumen_inventario  (Activos / Líneas)
 *   · trials.v_parcela_campo                                      (Trials)
 *
 * Auditoría de la base (001..025 contra el código del backend y los scripts): todas las tablas y columnas se usan;
 * solo estas vistas no las lee nadie y ninguna otra vista depende de ellas. No se pierden datos: son consultas guardadas.
 * Idempotente (DROP VIEW IF EXISTS). `down` las vuelve a crear tal como estaban.
 */

const VISTAS = {
  'v_activos_detalle': `
SELECT a.id,
    a.nombre,
    a.tipo_activo,
    a.codigo,
    a.serie,
    a.imagen,
    a.estado,
    a.descripcion,
    a.fecha_adquision,
    a.costo_adquision,
    a.tipo_constancia,
    a.nro_constancia,
    a.lugar_id,
    a.marca_id,
    a.proveedor_id,
    a.clasificacion,
    l.nombre AS lugar_nombre,
    l.inicial AS lugar_inicial,
    m.nombre AS marca_nombre,
    p.nombre AS proveedor_nombre
   FROM (((activo a
     LEFT JOIN lugar l ON ((l.id = a.lugar_id)))
     LEFT JOIN marca m ON ((m.id = a.marca_id)))
     LEFT JOIN proveedor p ON ((p.id = a.proveedor_id)))`,
  'v_lineas_detalle': `
SELECT li.id,
    li.numero,
    li.estado,
    li.fecha_asignacion,
    li.fecha_baja,
    li.motivo_baja,
    li.observaciones,
    pl.id AS plan_id,
    pl.nombre AS plan_nombre,
    pl.costo AS plan_costo,
    t.id AS telefonia_id,
    t.nombre AS telefonia_nombre,
    pe.id AS personal_id,
    pe.nombre AS personal_nombre,
    pe.departamento,
    pe.cargo,
    a.id AS activo_id,
    a.codigo AS activo_codigo,
    a.nombre AS activo_nombre
   FROM ((((linea li
     JOIN plan_telefonia pl ON ((pl.id = li.plan_id)))
     JOIN telefonia t ON ((t.id = pl.telefonia_id)))
     LEFT JOIN v_personal pe ON ((pe.id = li.personal_id)))
     LEFT JOIN activo a ON ((a.id = li.activo_id)))`,
  'v_resumen_inventario': `
SELECT COALESCE(l.nombre, 'Sin lugar'::character varying) AS lugar,
    a.estado,
    a.clasificacion,
    count(*) AS cantidad,
    COALESCE(sum(a.costo_adquision), (0)::numeric) AS valor_total
   FROM (activo a
     LEFT JOIN lugar l ON ((l.id = a.lugar_id)))
  GROUP BY COALESCE(l.nombre, 'Sin lugar'::character varying), a.estado, a.clasificacion`,
  'trials.v_parcela_campo': `
SELECT pc.id,
    pc.lote_id,
    l.center_id,
    l.numero AS lote_numero,
    pc.franja,
    pc.columna,
    chr((64 + pc.columna)) AS letra,
    ((((('L'::text || l.numero) || 'F'::text) || pc.franja) || 'C'::text) || chr((64 + pc.columna))) AS codigo
   FROM (trials.parcela_campo pc
     JOIN trials.lote l ON ((l.id = pc.lote_id)))`,
};

async function up(client) {
  for (const nombre of Object.keys(VISTAS)) {
    await client.query(`DROP VIEW IF EXISTS ${nombre}`);
  }
}

async function down(client) {
  // v_lineas_detalle apoya en v_personal (003); el resto solo en tablas
  for (const [nombre, definicion] of Object.entries(VISTAS)) {
    await client.query(`CREATE OR REPLACE VIEW ${nombre} AS ${definicion}`);
  }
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
