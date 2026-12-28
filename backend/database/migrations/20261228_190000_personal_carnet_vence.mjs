/**
 * Personal: vencimiento del carnet de identidad (el de la licencia ya existe en `licencia_vence`).
 * Con las dos fechas Recepción puede avisar de lo vencido o por vencer.
 */

export async function up(client) {
  await client.query(`ALTER TABLE personal ADD COLUMN IF NOT EXISTS carnet_vence date`);
}

export async function down(client) {
  await client.query(`ALTER TABLE personal DROP COLUMN IF EXISTS carnet_vence`);
}
