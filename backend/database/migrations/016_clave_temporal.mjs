export async function up(client) {
  await client.query(`ALTER TABLE usuario ADD COLUMN IF NOT EXISTS debe_cambiar_clave BOOLEAN NOT NULL DEFAULT FALSE;`);
}
export async function down(client) {
  await client.query(`ALTER TABLE usuario DROP COLUMN IF EXISTS debe_cambiar_clave;`);
}
