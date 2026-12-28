/**
 * 003 · Usuarios y permisos
 *
 * Reúne las antiguas 015_usuarios_y_permisos y (la parte de sesiones) 025_seguridad_sesiones_codigo_activo:
 *   · permisos `clientes` y `usuarios_comerciales`, clave temporal, nombre del usuario desde Personal;
 *   · `usuario.sesion_valida_desde`: al cambiar un administrador la clave de un usuario, los tokens anteriores dejan de valer.
 * Cada parte conserva su texto original y se ejecuta en orden; `down` las revierte en orden inverso. Idempotente.
 */

const P015 = (() => {
/**
 * 015 · Usuarios y permisos
 *
 * Unión de las migraciones del módulo (antes sueltas: 015_usuarios_y_permisos y 025_usuario_nombre_de_personal).
 *   · Permisos `clientes` y `usuarios_comerciales`, clave temporal (`usuario.debe_cambiar_clave`) e índice repetido de cargos.
 *   · El nombre del usuario sale de su ficha en Personal (disparadores en ambos sentidos).
 *
 * Cada parte conserva su texto original y se ejecuta en orden dentro de una sola transacción;
 * `down` las revierte en orden inverso. Idempotente.
 */

const PARTES = [
  // ── 015_usuarios_y_permisos ──
  (() => {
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

async function up(client) {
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

async function down(client) {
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

  return { up, down };
  })(),

  // ── 025_usuario_nombre_de_personal ──
  (() => {
/**
 * 025 · El nombre del usuario sale de Personal
 *
 * Todo usuario se une a una persona de Personal y su nombre es el de esa persona:
 *  · al vincular (o cambiar) la persona, el nombre del usuario se copia de su ficha;
 *  · si se corrige el nombre en Personal, se corrige también en sus usuarios;
 *  · los usuarios que ya estaban vinculados se ponen al día ahora.
 * Los usuarios sin persona vinculada conservan su nombre hasta que se les vincule una.
 */
async function up(client) {
  await client.query(`
    CREATE OR REPLACE FUNCTION trg_usuario_nombre_de_personal() RETURNS trigger AS $$
    BEGIN
      IF NEW.personal_id IS NOT NULL THEN
        NEW.nombre := COALESCE((SELECT p.nombre FROM personal p WHERE p.id = NEW.personal_id), NEW.nombre);
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    DROP TRIGGER IF EXISTS trg_usuario_nombre_de_personal ON usuario;
    CREATE TRIGGER trg_usuario_nombre_de_personal
      BEFORE INSERT OR UPDATE OF personal_id, nombre ON usuario
      FOR EACH ROW EXECUTE FUNCTION trg_usuario_nombre_de_personal();

    CREATE OR REPLACE FUNCTION trg_personal_nombre_a_usuario() RETURNS trigger AS $$
    BEGIN
      UPDATE usuario SET nombre = NEW.nombre WHERE personal_id = NEW.id AND nombre IS DISTINCT FROM NEW.nombre;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    DROP TRIGGER IF EXISTS trg_personal_nombre_a_usuario ON personal;
    CREATE TRIGGER trg_personal_nombre_a_usuario
      AFTER UPDATE OF nombre ON personal
      FOR EACH ROW EXECUTE FUNCTION trg_personal_nombre_a_usuario();

    UPDATE usuario u SET nombre = p.nombre
      FROM personal p
     WHERE p.id = u.personal_id AND u.nombre IS DISTINCT FROM p.nombre;
  `);
}

async function down(client) {
  await client.query(`
    DROP TRIGGER IF EXISTS trg_usuario_nombre_de_personal ON usuario;
    DROP TRIGGER IF EXISTS trg_personal_nombre_a_usuario ON personal;
    DROP FUNCTION IF EXISTS trg_usuario_nombre_de_personal();
    DROP FUNCTION IF EXISTS trg_personal_nombre_a_usuario();
  `);
}

  return { up, down };
  })(),
];

async function up(client) {
  for (const parte of PARTES) await parte.up(client);
}

async function down(client) {
  for (const parte of [...PARTES].reverse()) await parte.down(client);
}

return { up, down };
})();

const P025sesion = (() => {
async function up(client) {
  await client.query(`ALTER TABLE public.usuario ADD COLUMN IF NOT EXISTS sesion_valida_desde TIMESTAMPTZ`);
}

async function down(client) {
  await client.query(`ALTER TABLE public.usuario DROP COLUMN IF EXISTS sesion_valida_desde`);
}

return { up, down };
})();

const PARTES = [
  { nombre: '015_usuarios_y_permisos', ...P015 },
  { nombre: '025_sesiones_revocables', ...P025sesion },
];

export async function up(client) {
  for (const parte of PARTES) await parte.up(client);
}

export async function down(client) {
  for (const parte of [...PARTES].reverse()) await parte.down(client);
}
