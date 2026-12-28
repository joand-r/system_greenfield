/**
 * Préstamo de camioneta: observaciones al devolverla.
 * La nota del préstamo ya existe (`actividad_vehicular.motivo`); solo falta guardar lo que se observa al devolver.
 */

export async function up(client) {
  await client.query(`ALTER TABLE actividad_prestamo ADD COLUMN IF NOT EXISTS observaciones_devolucion text`);
}

export async function down(client) {
  await client.query(`ALTER TABLE actividad_prestamo DROP COLUMN IF EXISTS observaciones_devolucion`);
}
