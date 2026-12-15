/**
 * 021 · Limpieza: quita 4 vistas sin uso
 *
 * Unión de las migraciones por módulo (antes sueltas: 026_limpieza_vistas_sin_uso).
 * Cada parte conserva su texto original y se ejecuta en orden dentro de una sola transacción;
 * `down` las revierte en orden inverso. Idempotente.
 */

const PARTES = [
  // ── 026_limpieza_vistas_sin_uso ──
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
