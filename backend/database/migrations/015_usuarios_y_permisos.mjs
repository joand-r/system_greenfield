/**
 * 015 · Usuarios y permisos
 *
 * Une las antiguas 013_catalogos_clientes, 015_usuarios_comerciales y 016_clave_temporal.
 *
 *   · Permiso `clientes` (Gestión): los clientes los usan varios módulos. En bases antiguas la tabla pasa de
 *     `trials.cliente` a `public.cliente`; en una base nueva ya la creó la 014_trials_mapa.
 *   · Permiso `usuarios_comerciales` (Gestión): ver a los usuarios con rol Comercial, restablecerles la clave y desbloquearlos.
 *   · `usuario.debe_cambiar_clave`: la clave temporal obliga a cambiarla al ingresar.
 *   · Organización: se quita `idx_cargo_departamento`, que repetía lo que ya cubre `uq_cargo_nombre (departamento_id, lower(nombre))`.
 *
 * Idempotente. Los accesos por defecto de un permiso se dan solo cuando el permiso se crea (no pisan lo que ya se configuró en la matriz).
 */

/** Crea o actualiza un permiso. Devuelve true si es NUEVO. */
async function permiso(client, [clave, nombre, descripcion, ruta, grupo, orden]) {
  const { rows } = await client.query(
    `INSERT INTO modulo (clave, nombre, descripcion, ruta, grupo, orden) VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (clave) DO UPDATE SET nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion, ruta = EXCLUDED.ruta,
                                       grupo = EXCLUDED.grupo, orden = EXCLUDED.orden
     RETURNING (xmax = 0) AS nuevo`,
    [clave, nombre, descripcion, ruta, grupo, orden],
  );
  return rows[0].nuevo;
}

export async function up(client) {
  // ── Clientes ──
  await client.query(`
    DO $$
    BEGIN
      IF to_regclass('trials.cliente') IS NOT NULL AND to_regclass('public.cliente') IS NULL THEN
        ALTER TABLE trials.cliente SET SCHEMA public;
      END IF;
    END $$;
  `);
  const clientes = await permiso(client, [
    'clientes', 'Clientes', 'Clientes y empresas a las que se les hacen ensayos, visitas o entregas.', '/admin/clientes', 'Gestión', 12,
  ]);

  // ── Usuarios comerciales ──
  const comerciales = await permiso(client, [
    'usuarios_comerciales', 'Usuarios comerciales',
    'Ver los usuarios con rol Comercial, restablecer su PIN o contraseña y desbloquearlos.',
    '/admin/usuarios-comerciales', 'Gestión', 18,
  ]);

  for (const clave of [clientes && 'clientes', comerciales && 'usuarios_comerciales'].filter(Boolean)) {
    await client.query(
      `UPDATE rol_modulo rm SET acceso = TRUE
         FROM roles r, modulo m
        WHERE rm.rol_id = r.id AND rm.modulo_id = m.id AND r.nombre = 'Administrador' AND m.clave = $1`,
      [clave],
    );
  }

  // ── Clave temporal ──
  await client.query(`ALTER TABLE usuario ADD COLUMN IF NOT EXISTS debe_cambiar_clave BOOLEAN NOT NULL DEFAULT FALSE;`);

  // ── Organización: índice repetido ──
  await client.query(`
    DO $$
    BEGIN
      IF to_regclass('public.uq_cargo_nombre') IS NOT NULL THEN
        DROP INDEX IF EXISTS idx_cargo_departamento;
      END IF;
    END $$;
  `);
}

export async function down(client) {
  await client.query(`
    CREATE INDEX IF NOT EXISTS idx_cargo_departamento ON cargo (departamento_id);
    ALTER TABLE usuario DROP COLUMN IF EXISTS debe_cambiar_clave;
    DELETE FROM modulo WHERE clave IN ('usuarios_comerciales', 'clientes');
    DO $$
    BEGIN
      IF to_regclass('public.cliente') IS NOT NULL AND to_regclass('trials.cliente') IS NULL
         AND EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'trials') THEN
        ALTER TABLE public.cliente SET SCHEMA trials;
      END IF;
    END $$;
  `);
}
