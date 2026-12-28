/**
 * Activos: cantidad. Solo se usa en los Activos Menores (varias unidades en un mismo registro); los demás quedan en 1.
 */

export async function up(client) {
  await client.query(`ALTER TABLE activo ADD COLUMN IF NOT EXISTS cantidad integer NOT NULL DEFAULT 1`);
  await client.query(`ALTER TABLE activo DROP CONSTRAINT IF EXISTS activo_cantidad_check`);
  await client.query(`ALTER TABLE activo ADD CONSTRAINT activo_cantidad_check CHECK (cantidad >= 1)`);
}

export async function down(client) {
  await client.query(`ALTER TABLE activo DROP CONSTRAINT IF EXISTS activo_cantidad_check`);
  await client.query(`ALTER TABLE activo DROP COLUMN IF EXISTS cantidad`);
}
