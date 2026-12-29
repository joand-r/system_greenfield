/**
 * Una camioneta dada de baja deja de aparecer en el módulo Vehículos.
 *
 * `v_vehiculos_control` es la fuente de todo el módulo (control, alertas, solicitudes de mantenimiento, inicio, kilometraje,
 * información vehicular). Hasta hoy listaba también los vehículos con estado VENDIDO, DONADO, DANADO, TRANSFERIR o DESUSO.
 *
 *   - La vista conserva las mismas columnas y solo agrega esa condición al WHERE (CREATE OR REPLACE VIEW).
 *   - No toca tablas ni filas: el vehículo y todo su historial siguen en Activos (pestaña de bajas) y en Movimientos.
 *   - Se parte de la definición que tenga la base en ese momento. Si no tiene la forma esperada, se aborta sin cambiar nada.
 *   - Idempotente.
 *
 * down: devuelve la vista a su definición anterior.
 */

const ESTADOS_FUERA = ['TRANSFERIR', 'VENDIDO', 'DONADO', 'DANADO', 'DESUSO'];
const FILTRO_BASE = "((a.tipo_activo)::text = 'VEHICULO'::text)";
const FIN_ORIGINAL = new RegExp(`WHERE\\s+${FILTRO_BASE.replace(/[()]/g, '\\$&')}\\s*$`);
const FIN_NUEVO = /WHERE\s+\(\(\(a\.tipo_activo\)::text = 'VEHICULO'::text\)\s+AND\s+[\s\S]*\)\s*$/;

const definicion = async (client) => {
  const r = await client.query(`SELECT pg_get_viewdef('v_vehiculos_control'::regclass) AS definicion`);
  return r.rows[0].definicion.trim().replace(/;$/, '');
};

export async function up(client) {
  const actual = await definicion(client);
  if (FIN_NUEVO.test(actual)) return;
  if (!FIN_ORIGINAL.test(actual)) {
    throw new Error('v_vehiculos_control no tiene la forma esperada: no se modificó nada');
  }
  const lista = ESTADOS_FUERA.map((e) => `'${e}'::text`).join(', ');
  const nueva = actual.replace(
    FIN_ORIGINAL,
    `WHERE (${FILTRO_BASE} AND ((a.estado)::text <> ALL (ARRAY[${lista}])))`,
  );
  await client.query(`CREATE OR REPLACE VIEW v_vehiculos_control AS ${nueva}`);
}

export async function down(client) {
  const actual = await definicion(client);
  if (!FIN_NUEVO.test(actual)) return;
  const anterior = actual.replace(FIN_NUEVO, `WHERE ${FILTRO_BASE}`);
  await client.query(`CREATE OR REPLACE VIEW v_vehiculos_control AS ${anterior}`);
}
