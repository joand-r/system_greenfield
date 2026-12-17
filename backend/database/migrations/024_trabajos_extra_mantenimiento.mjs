/**
 * 024 · Trabajos extra en el mantenimiento
 *
 * Al validar un mantenimiento se pueden agregar trabajos que el taller hizo sin estar planificados
 * (por ejemplo, un cambio de aceite). Se guardan como realizados y se marcan con `es_extra`
 * para distinguirlos de lo planificado. Las alertas por kilometraje los toman igual que a los demás.
 */
export async function up(client) {
  await client.query('ALTER TABLE mantenimiento_detalle ADD COLUMN IF NOT EXISTS es_extra boolean NOT NULL DEFAULT false');
}

export async function down(client) {
  await client.query('ALTER TABLE mantenimiento_detalle DROP COLUMN IF EXISTS es_extra');
}
