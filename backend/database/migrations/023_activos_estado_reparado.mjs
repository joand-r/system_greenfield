/**
 * 023 · Estado de activo "Reparado"
 *
 * Agrega REPARADO al enum estadoactivo (hasta hoy: NUEVO, USADO, DISPONIBLE, DANADO, DONADO,
 * VENDIDO, TRANSFERIR, ASIGNADO, DESUSO). Un activo reparado sigue en uso: no cuenta como baja.
 *
 * No agrega columnas ni toca filas. Idempotente (IF NOT EXISTS).
 *
 * down: PostgreSQL no permite quitar un valor de un enum; el valor queda definido sin uso.
 */

export async function up(client) {
  await client.query(`ALTER TYPE estadoactivo ADD VALUE IF NOT EXISTS 'REPARADO'`);
}

export async function down() {
  // Un valor de enum no se puede eliminar sin recrear el tipo; se deja sin cambios.
}
